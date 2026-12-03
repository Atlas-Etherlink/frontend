import { erc20Abi, erc4626Abi, getAddress, isAddressEqual, type Address, type Hash, type PublicClient, type TransactionReceipt } from "viem";
import { AssetMismatchError } from "./errors";
import { assertChain, waitForSuccess, withGasMargin, type TxProgress, type TxWalletClient } from "./tx";

/** Position and exit limits read at one block. All amounts are base units. */
export interface WithdrawContext {
  asset: Address;
  assetDecimals: number;
  assetSymbol: string;
  shareDecimals: number;
  shareBalance: bigint;
  /** Value of all the account's shares, in asset units. */
  positionAssets: bigint;
  /** Assets the vault can pay this account right now, limited by market liquidity. */
  maxWithdraw: bigint;
  /** Shares the vault reports as redeemable. Informational only; see planWithdraw. */
  maxRedeem: bigint;
  blockNumber: bigint;
}

export async function readWithdrawContext(
  client: PublicClient,
  params: { vault: Address; account: Address; registryAsset?: string | null },
): Promise<WithdrawContext> {
  const vault = getAddress(params.vault);
  const account = getAddress(params.account);
  // cacheTime 0: a cached block number would show the pre-withdrawal position right after a receipt.
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });

  const asset = await client.readContract({ address: vault, abi: erc4626Abi, functionName: "asset", blockNumber });
  if (params.registryAsset && !isAddressEqual(getAddress(params.registryAsset), asset)) {
    throw new AssetMismatchError(params.registryAsset, asset);
  }

  const [assetDecimals, assetSymbol, shareDecimals, shareBalance, maxWithdraw, maxRedeem] = await Promise.all([
    client.readContract({ address: asset, abi: erc20Abi, functionName: "decimals", blockNumber }),
    client.readContract({ address: asset, abi: erc20Abi, functionName: "symbol", blockNumber }),
    client.readContract({ address: vault, abi: erc20Abi, functionName: "decimals", blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "balanceOf", args: [account], blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "maxWithdraw", args: [account], blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "maxRedeem", args: [account], blockNumber }),
  ]);
  const positionAssets =
    shareBalance === 0n
      ? 0n
      : await client.readContract({ address: vault, abi: erc4626Abi, functionName: "convertToAssets", args: [shareBalance], blockNumber });

  return { asset, assetDecimals, assetSymbol, shareDecimals, shareBalance, positionAssets, maxWithdraw, maxRedeem, blockNumber };
}

export type WithdrawCall = { fn: "withdraw"; assets: bigint } | { fn: "redeem"; shares: bigint };

export type WithdrawPlan =
  | { ok: true; call: WithdrawCall; full: boolean }
  | { ok: false; issue: "no-position" | "exceeds-position" | "exceeds-liquidity" };

/**
 * Turns an asset amount into a vault call. Asking for the whole position redeems every share, so share
 * rounding leaves no dust (`withdraw(position)` burns slightly fewer shares than the account holds).
 * A partial amount uses `withdraw`, which burns just enough shares for exactly that many assets.
 *
 * Liquidity is judged in assets with `maxWithdraw`, not with `maxRedeem`: MetaMorpho V1.1 derives
 * `maxRedeem` by converting back from assets and rounding down, so it sits a few wei of shares below
 * the balance even when the whole position is withdrawable, and its `redeem` doesn't enforce it.
 * Every call is still simulated before signing.
 */
export function planWithdraw(
  assets: bigint,
  ctx: Pick<WithdrawContext, "shareBalance" | "positionAssets" | "maxWithdraw">,
): WithdrawPlan {
  if (ctx.shareBalance === 0n) return { ok: false, issue: "no-position" };
  if (assets > ctx.positionAssets) return { ok: false, issue: "exceeds-position" };
  if (assets > ctx.maxWithdraw) return { ok: false, issue: "exceeds-liquidity" };
  if (assets === ctx.positionAssets) return { ok: true, call: { fn: "redeem", shares: ctx.shareBalance }, full: true };
  return { ok: true, call: { fn: "withdraw", assets }, full: false };
}

/** The most the account can take out right now: the full position, or less when liquidity is short. */
export function withdrawableNow(ctx: Pick<WithdrawContext, "positionAssets" | "maxWithdraw">): bigint {
  return ctx.maxWithdraw < ctx.positionAssets ? ctx.maxWithdraw : ctx.positionAssets;
}

/** Assets the call pays out (redeem) or shares it burns (withdraw), from the vault's preview functions. */
export function previewWithdrawCall(client: PublicClient, vault: Address, call: WithdrawCall): Promise<bigint> {
  const address = getAddress(vault);
  return call.fn === "redeem"
    ? client.readContract({ address, abi: erc4626Abi, functionName: "previewRedeem", args: [call.shares] })
    : client.readContract({ address, abi: erc4626Abi, functionName: "previewWithdraw", args: [call.assets] });
}

export interface ExecuteWithdrawParams {
  publicClient: PublicClient;
  walletClient: TxWalletClient;
  chainId: number;
  vault: Address;
  call: WithdrawCall;
  timeoutMs?: number;
  onProgress?: (progress: TxProgress) => void;
}

export interface WithdrawResult {
  hash: Hash;
  receipt: TransactionReceipt;
}

/**
 * Withdraws or redeems to the connected account, from the connected account's own shares, so no
 * approval is needed. Simulated right before signing; resolves only on a successful receipt.
 */
export async function executeWithdraw(params: ExecuteWithdrawParams): Promise<WithdrawResult> {
  const { publicClient, walletClient, chainId, call, onProgress } = params;
  const timeoutMs = params.timeoutMs ?? 120_000;
  const account = walletClient.account;
  const vault = getAddress(params.vault);
  const step = call.fn;

  onProgress?.({ step, phase: "simulating" });
  await assertChain(walletClient, chainId);
  const chain = walletClient.chain ?? null;
  let hash: Hash;
  if (call.fn === "redeem") {
    const { request } = await publicClient.simulateContract({
      account,
      address: vault,
      abi: erc4626Abi,
      functionName: "redeem",
      args: [call.shares, account.address, account.address],
    });
    onProgress?.({ step, phase: "signing" });
    hash = await walletClient.writeContract({ ...request, gas: withGasMargin(await publicClient.estimateContractGas(request)), chain });
  } else {
    const { request } = await publicClient.simulateContract({
      account,
      address: vault,
      abi: erc4626Abi,
      functionName: "withdraw",
      args: [call.assets, account.address, account.address],
    });
    onProgress?.({ step, phase: "signing" });
    hash = await walletClient.writeContract({ ...request, gas: withGasMargin(await publicClient.estimateContractGas(request)), chain });
  }
  onProgress?.({ step, phase: "pending", hash });
  const receipt = await waitForSuccess(publicClient, hash, timeoutMs);
  return { hash, receipt };
}
