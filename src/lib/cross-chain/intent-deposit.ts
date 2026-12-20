import {
  encodeFunctionData,
  erc20Abi,
  erc4626Abi,
  getAddress,
  isAddressEqual,
  type Address,
  type Hash,
  type Hex,
  type PublicClient,
  type TransactionReceipt,
} from "viem";
import { z } from "zod";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { CANONICAL_USDC_BY_CHAIN, TEZOS_X_DEFAULT_DEPOSIT_TOKEN, type TezosXDepositToken } from "@/lib/chain-config/chains";
import { assertChain, waitForSuccess, withGasMargin, type TxPhase, type TxWalletClient } from "@/lib/vault-actions/tx";

const RELAY_QUOTE_URL = "https://api.relay.link/quote";
const LIFI_CONTRACT_CALLS_URL = "https://li.quest/v1/quote/contractCalls";

const hexString = z.string().regex(/^0x[0-9a-fA-F]*$/);

const relayTxDataSchema = z.object({
  from: z.string().optional(),
  to: z.string(),
  data: hexString,
  value: z.union([z.string(), z.number()]).optional(),
  chainId: z.number().int().positive(),
});

const relayStepSchema = z.object({
  id: z.string(),
  kind: z.string().optional(),
  items: z
    .array(
      z.object({
        status: z.string().optional(),
        data: relayTxDataSchema.optional(),
        check: z
          .object({
            endpoint: z.string().optional(),
          })
          .optional(),
      }),
    )
    .default([]),
});

const relayQuoteResponseSchema = z.object({
  steps: z.array(relayStepSchema).min(1),
  fees: z
    .object({
      relayer: z
        .object({
          amountFormatted: z.string().optional(),
          amountUsd: z.string().optional(),
        })
        .optional(),
      gas: z
        .object({
          amountUsd: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  details: z
    .object({
      currencyIn: z
        .object({
          amount: z.string(),
          amountFormatted: z.string().optional(),
          amountUsd: z.string().optional(),
        })
        .optional(),
      currencyOut: z
        .object({
          amount: z.string(),
          amountFormatted: z.string().optional(),
        })
        .optional(),
      timeEstimate: z.number().optional(),
    })
    .optional(),
});

const lifiQuoteResponseSchema = z.object({
  id: z.string().optional(),
  tool: z.string().optional(),
  estimate: z.object({
    approvalAddress: z.string(),
    fromAmount: z.string(),
    toAmount: z.string(),
    executionDuration: z.number().optional(),
    feeCosts: z
      .array(
        z.object({
          amountUSD: z.string().optional(),
        }),
      )
      .optional(),
  }),
  transactionRequest: z.object({
    to: z.string(),
    data: hexString,
    value: z.string().optional(),
    chainId: z.number().int().positive(),
  }),
});

export type CrossChainSolverProvider = "relay" | "lifi";

export interface CrossChainPreparedTx {
  step: "approve" | "solver_deposit";
  to: Address;
  data: Hex;
  value: bigint;
}

export interface CrossChainIntentQuote {
  provider: CrossChainSolverProvider;
  originChainId: number;
  destinationChainId: number;
  originToken: Address;
  originTokenSymbol: string;
  originTokenDecimals: number;
  originIsNative: boolean;
  destinationAsset: Address;
  destinationVault: Address;
  recipient: Address;
  originAmountIn: bigint;
  destinationDepositAmount: bigint;
  estimatedFeeUsd: string | null;
  estimatedSeconds: number | null;
  txs: CrossChainPreparedTx[];
  statusEndpoint: string | null;
}

export interface CrossChainProgress {
  step: "approve" | "solver_deposit";
  phase: TxPhase;
  hash?: Hash | undefined;
}

export interface FetchCrossChainQuoteParams {
  account: Address;
  destinationChainId: number;
  destinationVault: Address;
  destinationAsset: Address;
  /** Exact amount of `destinationAsset` (in base units on destinationChainId) to deposit into the vault. */
  destinationDepositAmount: bigint;
  originPublicClient: PublicClient;
  /** Origin token on Tezos X (42793). Defaults to canonical USDC. */
  originToken?: TezosXDepositToken | undefined;
}

function parseValueBigInt(raw: string | number | undefined): bigint {
  if (raw === undefined || raw === "" || raw === 0 || raw === "0") return 0n;
  return BigInt(raw);
}

/**
 * Builds ABI-encoded destination ERC-20 `approve` + ERC-4626 `deposit(amount, recipient)` calldata
 * so minted Vault V2 shares always credit directly to the user's non-custodial `account` address.
 */
export function buildDestinationVaultCalls(params: {
  destinationAsset: Address;
  destinationVault: Address;
  destinationAmount: bigint;
  recipient: Address;
}): { approveData: Hex; depositData: Hex } {
  const asset = getAddress(params.destinationAsset);
  const vault = getAddress(params.destinationVault);
  const recipient = getAddress(params.recipient);
  void asset;
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [vault, params.destinationAmount],
  });
  const depositData = encodeFunctionData({
    abi: erc4626Abi,
    functionName: "deposit",
    args: [params.destinationAmount, recipient],
  });
  return { approveData, depositData };
}

async function quoteViaRelay(params: FetchCrossChainQuoteParams): Promise<CrossChainIntentQuote> {
  const originUsdc = CANONICAL_USDC_BY_CHAIN[ETHERLINK_CHAIN_ID];
  if (!originUsdc) throw new Error("Origin USDC configuration missing for Tezos X (42793).");

  const account = getAddress(params.account);
  const destVault = getAddress(params.destinationVault);
  const destAsset = getAddress(params.destinationAsset);
  const { approveData, depositData } = buildDestinationVaultCalls({
    destinationAsset: destAsset,
    destinationVault: destVault,
    destinationAmount: params.destinationDepositAmount,
    recipient: account,
  });

  const response = await fetch(RELAY_QUOTE_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      user: account,
      recipient: account,
      originChainId: ETHERLINK_CHAIN_ID,
      destinationChainId: params.destinationChainId,
      originCurrency: originUsdc.address,
      destinationCurrency: destAsset,
      amount: params.destinationDepositAmount.toString(),
      tradeType: "EXACT_OUTPUT",
      txs: [
        { to: destAsset, value: "0", data: approveData },
        { to: destVault, value: "0", data: depositData },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Relay quote failed with status ${response.status}`);
  }

  const parsed = relayQuoteResponseSchema.parse(await response.json());
  const preparedTxs: CrossChainPreparedTx[] = [];
  let statusEndpoint: string | null = null;

  for (const step of parsed.steps) {
    for (const item of step.items) {
      if (item.check?.endpoint) {
        statusEndpoint = item.check.endpoint.startsWith("http")
          ? item.check.endpoint
          : `https://api.relay.link${item.check.endpoint}`;
      }
      if (!item.data) continue;
      if (item.data.chainId !== ETHERLINK_CHAIN_ID) {
        throw new Error(`Relay returned unexpected step chainId ${item.data.chainId}; expected ${ETHERLINK_CHAIN_ID}`);
      }
      const isApprove = step.id.toLowerCase().includes("approve");
      preparedTxs.push({
        step: isApprove ? "approve" : "solver_deposit",
        to: getAddress(item.data.to),
        data: item.data.data as Hex,
        value: parseValueBigInt(item.data.value),
      });
    }
  }

  if (!preparedTxs.some((tx) => tx.step === "solver_deposit")) {
    throw new Error("Relay quote returned no executable solver deposit step.");
  }

  const originAmountIn = parsed.details?.currencyIn?.amount
    ? BigInt(parsed.details.currencyIn.amount)
    : params.destinationDepositAmount;

  return {
    provider: "relay",
    originChainId: ETHERLINK_CHAIN_ID,
    destinationChainId: params.destinationChainId,
    originToken: originUsdc.address,
    originTokenSymbol: originUsdc.symbol,
    originTokenDecimals: originUsdc.decimals,
    originIsNative: false,
    destinationAsset: destAsset,
    destinationVault: destVault,
    recipient: account,
    originAmountIn,
    destinationDepositAmount: params.destinationDepositAmount,
    estimatedFeeUsd: parsed.fees?.relayer?.amountUsd ?? null,
    estimatedSeconds: parsed.details?.timeEstimate ?? null,
    txs: preparedTxs,
    statusEndpoint,
  };
}

async function quoteViaLifi(params: FetchCrossChainQuoteParams): Promise<CrossChainIntentQuote> {
  const originToken = params.originToken ?? TEZOS_X_DEFAULT_DEPOSIT_TOKEN;
  const account = getAddress(params.account);
  const destVault = getAddress(params.destinationVault);
  const destAsset = getAddress(params.destinationAsset);
  const { depositData } = buildDestinationVaultCalls({
    destinationAsset: destAsset,
    destinationVault: destVault,
    destinationAmount: params.destinationDepositAmount,
    recipient: account,
  });

  const response = await fetch(LIFI_CONTRACT_CALLS_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      fromChain: ETHERLINK_CHAIN_ID,
      fromToken: originToken.address,
      fromAddress: account,
      toChain: params.destinationChainId,
      toToken: destAsset,
      toAmount: params.destinationDepositAmount.toString(),
      integrator: "atlas-tezos-x",
      contractCalls: [
        {
          fromAmount: params.destinationDepositAmount.toString(),
          fromTokenAddress: destAsset,
          toContractAddress: destVault,
          toContractCallData: depositData,
          toContractGasLimit: "350000",
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`LI.FI Composer quote failed with status ${response.status}`);
  }

  const parsed = lifiQuoteResponseSchema.parse(await response.json());
  if (parsed.transactionRequest.chainId !== ETHERLINK_CHAIN_ID) {
    throw new Error(`LI.FI returned unexpected chainId ${parsed.transactionRequest.chainId}; expected ${ETHERLINK_CHAIN_ID}`);
  }

  const originAmountIn = BigInt(parsed.estimate.fromAmount);
  const txs: CrossChainPreparedTx[] = [];

  if (!originToken.isNative) {
    const approvalAddress = getAddress(parsed.estimate.approvalAddress);
    const allowance = await params.originPublicClient.readContract({
      address: originToken.address,
      abi: erc20Abi,
      functionName: "allowance",
      args: [account, approvalAddress],
    });

    if (allowance < originAmountIn) {
      // Exact approval only — never infinite approval.
      txs.push({
        step: "approve",
        to: originToken.address,
        data: encodeFunctionData({
          abi: erc20Abi,
          functionName: "approve",
          args: [approvalAddress, originAmountIn],
        }),
        value: 0n,
      });
    }
  }

  txs.push({
    step: "solver_deposit",
    to: getAddress(parsed.transactionRequest.to),
    data: parsed.transactionRequest.data as Hex,
    value: parseValueBigInt(parsed.transactionRequest.value),
  });

  const totalFeesUsd = (parsed.estimate.feeCosts ?? []).reduce((acc, f) => acc + (Number(f.amountUSD) || 0), 0);

  return {
    provider: "lifi",
    originChainId: ETHERLINK_CHAIN_ID,
    destinationChainId: params.destinationChainId,
    originToken: originToken.address,
    originTokenSymbol: originToken.symbol,
    originTokenDecimals: originToken.decimals,
    originIsNative: originToken.isNative,
    destinationAsset: destAsset,
    destinationVault: destVault,
    recipient: account,
    originAmountIn,
    destinationDepositAmount: params.destinationDepositAmount,
    estimatedFeeUsd: totalFeesUsd > 0 ? totalFeesUsd.toFixed(2) : null,
    estimatedSeconds: parsed.estimate.executionDuration ?? null,
    txs,
    statusEndpoint: null,
  };
}

/**
 * Requests a 1-click deposit quote from Tezos X (42793) into either a same-chain V1.1 vault (`42793`)
 * or a cross-chain Vault V2 (`8453` / `1`).
 * - `USDC -> USDC` cross-chain uses Relay primary with LI.FI Composer fallback.
 * - Non-USDC origin tokens (`XTZ`, `WXTZ`, `WETH`) or same-chain swap+deposit use LI.FI Composer directly.
 */
export async function fetchCrossChainIntentQuote(params: FetchCrossChainQuoteParams): Promise<CrossChainIntentQuote> {
  const originToken = params.originToken ?? TEZOS_X_DEFAULT_DEPOSIT_TOKEN;
  const isCrossChainUsdc =
    params.destinationChainId !== ETHERLINK_CHAIN_ID && originToken.symbol === "USDC" && !originToken.isNative;

  if (!isCrossChainUsdc) {
    return quoteViaLifi({ ...params, originToken });
  }

  try {
    return await quoteViaRelay(params);
  } catch (relayErr) {
    try {
      return await quoteViaLifi({ ...params, originToken });
    } catch (lifiErr) {
      const rMsg = relayErr instanceof Error ? relayErr.message : "Relay unavailable";
      const lMsg = lifiErr instanceof Error ? lifiErr.message : "LI.FI unavailable";
      throw new Error(`No cross-chain solver route available right now (${rMsg}; ${lMsg}).`);
    }
  }
}

export interface ExecuteCrossChainIntentParams {
  originPublicClient: PublicClient;
  destinationPublicClient: PublicClient;
  walletClient: TxWalletClient;
  quote: CrossChainIntentQuote;
  timeoutMs?: number;
  onProgress?: (progress: CrossChainProgress) => void;
}

export interface CrossChainIntentResult {
  provider: CrossChainSolverProvider;
  approveHash?: Hash | undefined;
  originTxHash: Hash;
  originReceipt: TransactionReceipt;
  expectedShares: bigint | null;
  statusEndpoint: string | null;
}

/**
 * Executes a validated 1-click cross-chain deposit from Tezos X Mainnet (42793).
 * Re-verifies destination vault `asset()`, checks user balance on 42793, simulates every transaction
 * immediately before signing, and requires a confirmed Tezos X receipt before reporting submission.
 */
export async function executeCrossChainIntentDeposit(
  params: ExecuteCrossChainIntentParams,
): Promise<CrossChainIntentResult> {
  const { originPublicClient, destinationPublicClient, walletClient, quote, onProgress } = params;
  const timeoutMs = params.timeoutMs ?? 120_000;
  const account = walletClient.account;

  if (!isAddressEqual(account.address, quote.recipient)) {
    throw new Error("Quote recipient does not match the connected wallet.");
  }

  // Verify destination vault truly uses the quoted underlying asset onchain.
  const onchainDestAsset = await destinationPublicClient.readContract({
    address: quote.destinationVault,
    abi: erc4626Abi,
    functionName: "asset",
  });
  if (!isAddressEqual(onchainDestAsset, quote.destinationAsset)) {
    throw new Error(`Destination vault asset mismatch: expected ${quote.destinationAsset}, got ${onchainDestAsset}`);
  }

  const expectedShares = await destinationPublicClient
    .readContract({
      address: quote.destinationVault,
      abi: erc4626Abi,
      functionName: "previewDeposit",
      args: [quote.destinationDepositAmount],
    })
    .catch(() => null);

  const originBalance = quote.originIsNative
    ? await originPublicClient.getBalance({ address: account.address })
    : await originPublicClient.readContract({
        address: quote.originToken,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [account.address],
      });
  if (originBalance < quote.originAmountIn) {
    throw new Error(`Insufficient ${quote.originTokenSymbol} balance on Tezos X to cover deposit and fees.`);
  }

  let approveHash: Hash | undefined;
  let originTxHash: Hash | undefined;
  let originReceipt: TransactionReceipt | undefined;

  for (const tx of quote.txs) {
    onProgress?.({ step: tx.step, phase: "simulating" });
    await assertChain(walletClient, ETHERLINK_CHAIN_ID);
    await originPublicClient.call({
      account: account.address,
      to: tx.to,
      data: tx.data,
      value: tx.value,
    });
    const gasEstimate = await originPublicClient.estimateGas({
      account: account.address,
      to: tx.to,
      data: tx.data,
      value: tx.value,
    });
    onProgress?.({ step: tx.step, phase: "signing" });
    const hash = await walletClient.sendTransaction({
      account,
      chain: walletClient.chain ?? null,
      to: tx.to,
      data: tx.data,
      value: tx.value,
      gas: withGasMargin(gasEstimate),
    });
    onProgress?.({ step: tx.step, phase: "pending", hash });
    const receipt = await waitForSuccess(originPublicClient, hash, timeoutMs);
    if (tx.step === "approve") {
      approveHash = hash;
    } else {
      originTxHash = hash;
      originReceipt = receipt;
    }
  }

  if (!originTxHash || !originReceipt) {
    throw new Error("Cross-chain solver deposit transaction did not produce a confirmed receipt.");
  }

  return {
    provider: quote.provider,
    approveHash,
    originTxHash,
    originReceipt,
    expectedShares,
    statusEndpoint: quote.statusEndpoint,
  };
}
