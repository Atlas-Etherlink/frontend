import {
  erc20Abi,
  erc4626Abi,
  getAddress,
  isAddressEqual,
  type Address,
  type Hash,
  type PublicClient,
  type TransactionReceipt,
} from "viem";
import { AssetMismatchError } from "./errors";
import { assertChain, waitForSuccess, withGasMargin, type TxPhase, type TxProgress, type TxStep, type TxWalletClient } from "./tx";

/** Wallet and vault state read right before a deposit. All amounts are base units. */
export interface DepositContext {
  asset: Address;
  assetDecimals: number;
  assetSymbol: string;
  shareDecimals: number;
  assetBalance: bigint;
  allowance: bigint;
  maxDeposit: bigint;
  shareBalance: bigint;
  /** Current value of the account's shares in asset units. */
  positionAssets: bigint;
  blockNumber: bigint;
}

/**
 * Reads everything the deposit form needs at one block. The vault's on-chain `asset()` is the
 * source of truth; a registry asset that disagrees blocks the deposit.
 */
export async function readDepositContext(
  client: PublicClient,
  params: { vault: Address; account: Address; registryAsset?: string | null },
): Promise<DepositContext> {
  const vault = getAddress(params.vault);
  const account = getAddress(params.account);
  // cacheTime 0: viem otherwise reuses a block number for ~4s, which reads pre-deposit state right after a receipt.
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });

  const asset = await client.readContract({ address: vault, abi: erc4626Abi, functionName: "asset", blockNumber });
  if (params.registryAsset && !isAddressEqual(getAddress(params.registryAsset), asset)) {
    throw new AssetMismatchError(params.registryAsset, asset);
  }

  const [assetDecimals, assetSymbol, shareDecimals, assetBalance, allowance, maxDeposit, shareBalance] = await Promise.all([
    client.readContract({ address: asset, abi: erc20Abi, functionName: "decimals", blockNumber }),
    client.readContract({ address: asset, abi: erc20Abi, functionName: "symbol", blockNumber }),
    client.readContract({ address: vault, abi: erc20Abi, functionName: "decimals", blockNumber }),
    client.readContract({ address: asset, abi: erc20Abi, functionName: "balanceOf", args: [account], blockNumber }),
    client.readContract({ address: asset, abi: erc20Abi, functionName: "allowance", args: [account, vault], blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "maxDeposit", args: [account], blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "balanceOf", args: [account], blockNumber }),
  ]);
  const positionAssets =
    shareBalance === 0n
      ? 0n
      : await client.readContract({
          address: vault,
          abi: erc4626Abi,
          functionName: "convertToAssets",
          args: [shareBalance],
          blockNumber,
        });

  return {
    asset,
    assetDecimals,
    assetSymbol,
    shareDecimals,
    assetBalance,
    allowance,
    maxDeposit,
    shareBalance,
    positionAssets,
    blockNumber,
  };
}

export type DepositPlan =
  | { ok: true; needsApproval: boolean }
  | { ok: false; issue: "exceeds-balance" | "exceeds-max-deposit" };

/** Pure check of an amount against the context. Approval is for the exact amount only. */
export function planDeposit(amount: bigint, ctx: Pick<DepositContext, "assetBalance" | "allowance" | "maxDeposit">): DepositPlan {
  if (amount > ctx.assetBalance) return { ok: false, issue: "exceeds-balance" };
  if (amount > ctx.maxDeposit) return { ok: false, issue: "exceeds-max-deposit" };
  return { ok: true, needsApproval: ctx.allowance < amount };
}

export function previewDepositShares(client: PublicClient, vault: Address, amount: bigint): Promise<bigint> {
  return client.readContract({ address: getAddress(vault), abi: erc4626Abi, functionName: "previewDeposit", args: [amount] });
}

export type DepositStep = Extract<TxStep, "approve" | "deposit">;
export type DepositPhase = TxPhase;
export type DepositProgress = TxProgress;

export interface ExecuteDepositParams {
  publicClient: PublicClient;
  walletClient: TxWalletClient;
  chainId: number;
  vault: Address;
  asset: Address;
  amount: bigint;
  needsApproval: boolean;
  /** Receipt wait limit. A timeout is reported as "not confirmed", never as success or failure. */
  timeoutMs?: number;
  onProgress?: (progress: DepositProgress) => void;
}

export interface DepositResult {
  approveHash?: Hash | undefined;
  depositHash: Hash;
  receipt: TransactionReceipt;
}

/**
 * Exact-asset deposit into an ERC-4626 vault: optional exact approval, then `deposit(amount, account)`.
 * Each transaction is simulated right before the wallet is asked to sign it, and the chain is
 * re-checked before every signature. Resolves only after a successful deposit receipt.
 */
export async function executeDeposit(params: ExecuteDepositParams): Promise<DepositResult> {
  const { publicClient, walletClient, chainId, amount, onProgress } = params;
  const timeoutMs = params.timeoutMs ?? 120_000;
  const account = walletClient.account;
  const vault = getAddress(params.vault);
  const asset = getAddress(params.asset);
  let approveHash: Hash | undefined;

  if (params.needsApproval) {
    onProgress?.({ step: "approve", phase: "simulating" });
    await assertChain(walletClient, chainId);
    const { request } = await publicClient.simulateContract({
      account,
      address: asset,
      abi: erc20Abi,
      functionName: "approve",
      args: [vault, amount],
    });
    onProgress?.({ step: "approve", phase: "signing" });
    approveHash = await walletClient.writeContract({ ...request, gas: withGasMargin(await publicClient.estimateContractGas(request)), chain: walletClient.chain ?? null });
    onProgress?.({ step: "approve", phase: "pending", hash: approveHash });
    await waitForSuccess(publicClient, approveHash, timeoutMs);
  }

  onProgress?.({ step: "deposit", phase: "simulating" });
  await assertChain(walletClient, chainId);
  const { request } = await publicClient.simulateContract({
    account,
    address: vault,
    abi: erc4626Abi,
    functionName: "deposit",
    args: [amount, account.address],
  });
  onProgress?.({ step: "deposit", phase: "signing" });
  const depositHash = await walletClient.writeContract({ ...request, gas: withGasMargin(await publicClient.estimateContractGas(request)), chain: walletClient.chain ?? null });
  onProgress?.({ step: "deposit", phase: "pending", hash: depositHash });
  const receipt = await waitForSuccess(publicClient, depositHash, timeoutMs);

  return { approveHash, depositHash, receipt };
}
