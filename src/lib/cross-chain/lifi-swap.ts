import {
  encodeFunctionData,
  erc20Abi,
  getAddress,
  type Address,
  type Hash,
  type Hex,
  type PublicClient,
  type TransactionReceipt,
} from "viem";
import { z } from "zod";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import type { TezosXDepositToken } from "@/lib/chain-config/chains";
import { assertChain, waitForSuccess, withGasMargin, type TxPhase, type TxWalletClient } from "@/lib/vault-actions/tx";

const LIFI_QUOTE_URL = "https://li.quest/v1/quote";
const hexString = z.string().regex(/^0x[0-9a-fA-F]*$/);

const lifiSwapQuoteSchema = z.object({
  tool: z.string().default("lifi"),
  estimate: z.object({
    approvalAddress: z.string().optional(),
    toAmount: z.string(),
    toAmountMin: z.string().optional(),
    executionDuration: z.number().optional(),
    feeCosts: z
      .array(
        z.object({
          amountUSD: z.string().optional(),
        }),
      )
      .optional(),
    gasCosts: z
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

export interface TezosXSwapTx {
  step: "approve" | "swap";
  to: Address;
  data: Hex;
  value: bigint;
}

export interface TezosXSwapQuote {
  tool: string;
  fromToken: TezosXDepositToken;
  toToken: TezosXDepositToken;
  fromAmount: bigint;
  toAmount: bigint;
  toAmountMin: bigint;
  estimatedFeeUsd: string | null;
  estimatedGasUsd: string | null;
  txs: TezosXSwapTx[];
}

export interface FetchTezosXSwapQuoteParams {
  account: Address;
  fromToken: TezosXDepositToken;
  toToken: TezosXDepositToken;
  fromAmount: bigint;
  publicClient: PublicClient;
}

export interface ExecuteTezosXSwapParams {
  publicClient: PublicClient;
  walletClient: TxWalletClient;
  quote: TezosXSwapQuote;
  timeoutMs?: number;
  onProgress?: (progress: { step: "approve" | "swap"; phase: TxPhase; hash?: Hash | undefined }) => void;
}

export interface TezosXSwapResult {
  approveHash?: Hash | undefined;
  swapHash: Hash;
  receipt: TransactionReceipt;
  receivedAmountEstimate: bigint;
}

function sumUsd(costs?: Array<{ amountUSD?: string | undefined }>): string | null {
  if (!costs || costs.length === 0) return null;
  const total = costs.reduce((acc, item) => acc + (Number(item.amountUSD) || 0), 0);
  if (!Number.isFinite(total) || total <= 0) return null;
  return total < 0.01 ? "< 0.01" : total.toFixed(2);
}

function parseValue(raw: string | undefined): bigint {
  if (!raw || raw === "0" || raw === "0x0") return 0n;
  return BigInt(raw);
}

/**
 * Fetches a live same-chain swap quote on Tezos X (42793) via LI.FI `GET /v1/quote`
 * (routes through live Etherlink DEXs such as Fly & KyberSwap).
 * Uses exact ERC-20 approval only when `fromToken` is not native XTZ.
 */
export async function fetchTezosXSwapQuote(params: FetchTezosXSwapQuoteParams): Promise<TezosXSwapQuote> {
  const { account, fromToken, toToken, fromAmount, publicClient } = params;
  if (fromAmount <= 0n) {
    throw new Error("Swap amount must be greater than zero.");
  }

  const url = new URL(LIFI_QUOTE_URL);
  url.searchParams.set("fromChain", String(ETHERLINK_CHAIN_ID));
  url.searchParams.set("toChain", String(ETHERLINK_CHAIN_ID));
  url.searchParams.set("fromToken", fromToken.address);
  url.searchParams.set("toToken", toToken.address);
  url.searchParams.set("fromAmount", fromAmount.toString());
  url.searchParams.set("fromAddress", getAddress(account));
  url.searchParams.set("integrator", "atlas-tezos-x");

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`LI.FI swap quote failed with status ${response.status}`);
  }

  const parsed = lifiSwapQuoteSchema.parse(await response.json());
  if (parsed.transactionRequest.chainId !== ETHERLINK_CHAIN_ID) {
    throw new Error(
      `LI.FI returned unexpected chainId ${parsed.transactionRequest.chainId}; expected ${ETHERLINK_CHAIN_ID}`,
    );
  }

  const txs: TezosXSwapTx[] = [];
  if (!fromToken.isNative && parsed.estimate.approvalAddress) {
    const approvalAddress = getAddress(parsed.estimate.approvalAddress);
    const allowance = await publicClient.readContract({
      address: fromToken.address,
      abi: erc20Abi,
      functionName: "allowance",
      args: [getAddress(account), approvalAddress],
    });
    if (allowance < fromAmount) {
      txs.push({
        step: "approve",
        to: fromToken.address,
        data: encodeFunctionData({
          abi: erc20Abi,
          functionName: "approve",
          args: [approvalAddress, fromAmount],
        }),
        value: 0n,
      });
    }
  }

  txs.push({
    step: "swap",
    to: getAddress(parsed.transactionRequest.to),
    data: parsed.transactionRequest.data as Hex,
    value: parseValue(parsed.transactionRequest.value),
  });

  const toAmount = BigInt(parsed.estimate.toAmount);
  const toAmountMin = parsed.estimate.toAmountMin ? BigInt(parsed.estimate.toAmountMin) : toAmount;

  return {
    tool: parsed.tool,
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    toAmountMin,
    estimatedFeeUsd: sumUsd(parsed.estimate.feeCosts),
    estimatedGasUsd: sumUsd(parsed.estimate.gasCosts),
    txs,
  };
}

/**
 * Executes a quoted Tezos X (42793) swap with balance verification, exact approval,
 * pre-sign simulation, and confirmed receipt wait.
 */
export async function executeTezosXSwap(params: ExecuteTezosXSwapParams): Promise<TezosXSwapResult> {
  const { publicClient, walletClient, quote, onProgress } = params;
  const timeoutMs = params.timeoutMs ?? 120_000;
  const account = walletClient.account;

  const balance = quote.fromToken.isNative
    ? await publicClient.getBalance({ address: account.address })
    : await publicClient.readContract({
        address: quote.fromToken.address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [account.address],
      });
  if (balance < quote.fromAmount) {
    throw new Error(`Insufficient ${quote.fromToken.symbol} balance on Tezos X.`);
  }

  let approveHash: Hash | undefined;
  let swapHash: Hash | undefined;
  let receipt: TransactionReceipt | undefined;

  for (const tx of quote.txs) {
    onProgress?.({ step: tx.step, phase: "simulating" });
    await assertChain(walletClient, ETHERLINK_CHAIN_ID);
    await publicClient.call({
      account: account.address,
      to: tx.to,
      data: tx.data,
      value: tx.value,
    });
    const gasEstimate = await publicClient.estimateGas({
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
    const txReceipt = await waitForSuccess(publicClient, hash, timeoutMs);
    if (tx.step === "approve") {
      approveHash = hash;
    } else {
      swapHash = hash;
      receipt = txReceipt;
    }
  }

  if (!swapHash || !receipt) {
    throw new Error("Swap transaction did not produce a confirmed receipt.");
  }

  return {
    approveHash,
    swapHash,
    receipt,
    receivedAmountEstimate: quote.toAmount,
  };
}
