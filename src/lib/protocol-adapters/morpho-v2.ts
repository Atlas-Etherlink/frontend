import { erc20Abi, erc4626Abi, getAddress, isAddressEqual, maxUint256, parseAbi, zeroAddress, type Address, type PublicClient } from "viem";
import { z } from "zod";
import { getPublicClientForChain } from "@/lib/chain-config/public-client";
import { AssetMismatchError } from "@/lib/vault-actions/errors";
import { executeDeposit, type DepositContext, type DepositResult, type ExecuteDepositParams } from "@/lib/vault-actions/deposit";
import {
  executeWithdraw,
  planWithdraw,
  previewWithdrawCall,
  type ExecuteWithdrawParams,
  type WithdrawCall,
  type WithdrawContext,
  type WithdrawPlan,
  type WithdrawResult,
} from "@/lib/vault-actions/withdraw";

const MORPHO_API_BASE = "https://api.morpho.org";
const WAD_FLOAT = 1e18;

const vaultV2GateAbi = parseAbi([
  "function receiveSharesGate() view returns (address)",
  "function receiveAssetsGate() view returns (address)",
]);

const v2ConfigResponseSchema = z.object({
  data: z.object({
    chain_id: z.number().int().positive(),
    address: z.string().optional(),
    vault_address: z.string().optional(),
    version: z.string().optional(),
    name: z.string().nullable().optional(),
    symbol: z.string().nullable().optional(),
    asset: z
      .object({
        address: z.string(),
        decimals: z.number().optional(),
        name: z.string().optional(),
        symbol: z.string().optional(),
      })
      .optional(),
    asset_address: z.string().optional(),
    factory_address: z.string().nullable().optional(),
    creation_block_number: z.string().nullable().optional(),
    creation_timestamp: z.number().nullable().optional(),
    management_fee_wad: z.string().nullable().optional(),
    management_fee_recipient: z.string().nullable().optional(),
    performance_fee_wad: z.string().nullable().optional(),
    performance_fee_recipient: z.string().nullable().optional(),
    owner: z.string().nullable().optional(),
    curator: z.string().nullable().optional(),
  }),
});

const v2StateResponseSchema = z.object({
  data: z.object({
    chain_id: z.number().int().positive(),
    address: z.string(),
    last_indexed_block: z.string(),
    last_accrual_timestamp: z.number().nullable().optional(),
    total_assets: z.string(),
    total_supply: z.string(),
    withdrawable_assets: z.string(),
    allocated_assets: z.string(),
    idle_assets: z.string(),
    share_price_ray: z.string().nullable().optional(),
  }),
});

const v2WithdrawalOptionsSchema = z.object({
  data: z.object({
    chain_id: z.number().int().positive(),
    vault_address: z.string(),
    liquidity_adapter_available_assets: z.string(),
    idle_assets: z.string(),
    adapter_penalties: z
      .array(
        z.object({
          adapter_address: z.string(),
          adapter_kind: z.string(),
          force_deallocatable_assets: z.string(),
          penalty_rate_wad: z.string().nullable().optional(),
        }),
      )
      .default([]),
  }),
});

export interface MorphoV2VaultDetail {
  chainId: number;
  vaultAddress: Address;
  assetAddress: Address;
  factoryAddress: Address | null;
  owner: Address | null;
  curator: Address | null;
  performanceFeeRatio: number | null;
  managementFeeRatio: number | null;
  performanceFeeRecipient: Address | null;
  managementFeeRecipient: Address | null;
  totalAssets: bigint;
  totalSupply: bigint;
  withdrawableAssets: bigint;
  allocatedAssets: bigint;
  idleAssets: bigint;
  lastIndexedBlock: bigint;
  adapterPenalties: ReadonlyArray<{
    adapterAddress: Address;
    adapterKind: string;
    forceDeallocatableAssets: bigint;
    penaltyRateRatio: number | null;
  }>;
}

function wadToRatio(wad: string | null | undefined): number | null {
  if (!wad) return null;
  const num = Number(wad);
  if (!Number.isFinite(num) || num < 0) return null;
  return num / WAD_FLOAT;
}

function optAddr(raw: string | null | undefined): Address | null {
  if (!raw) return null;
  try {
    return getAddress(raw);
  } catch {
    return null;
  }
}

/**
 * Fetches rich Morpho Vault V2 configuration, state, and withdrawal liquidity from Morpho's REST API.
 * Strictly separated from MetaMorpho V1.1: V2 has both performance + management fees, adapter allocations,
 * and `maxDeposit` / `maxWithdraw` onchain return 0 by design (see Morpho Earn Vault V2 docs).
 */
export async function fetchMorphoV2Detail(chainId: number, vaultAddress: string): Promise<MorphoV2VaultDetail> {
  const checksumAddr = getAddress(vaultAddress);
  const selector = `${chainId}:${checksumAddr}`;

  const [cfgRes, stateRes, optRes] = await Promise.all([
    fetch(`${MORPHO_API_BASE}/v0/vaults-v2/${selector}`),
    fetch(`${MORPHO_API_BASE}/v1/vaults-v2/${selector}/state`),
    fetch(`${MORPHO_API_BASE}/v0/vaults-v2/${selector}/withdrawal-options`).catch(() => null),
  ]);

  if (!cfgRes.ok || !stateRes.ok) {
    throw new Error(`Morpho V2 API returned ${cfgRes.status}/${stateRes.status} for ${selector}`);
  }

  const cfg = v2ConfigResponseSchema.parse(await cfgRes.json()).data;
  const state = v2StateResponseSchema.parse(await stateRes.json()).data;
  const withdrawOpts = optRes && optRes.ok ? v2WithdrawalOptionsSchema.safeParse(await optRes.json()) : null;

  const rawAssetAddress = cfg.asset?.address ?? cfg.asset_address;
  if (!rawAssetAddress) {
    throw new Error(`Morpho V2 config missing asset address for ${selector}`);
  }

  return {
    chainId,
    vaultAddress: checksumAddr,
    assetAddress: getAddress(rawAssetAddress),
    factoryAddress: optAddr(cfg.factory_address),
    owner: optAddr(cfg.owner),
    curator: optAddr(cfg.curator),
    performanceFeeRatio: wadToRatio(cfg.performance_fee_wad),
    managementFeeRatio: wadToRatio(cfg.management_fee_wad),
    performanceFeeRecipient: optAddr(cfg.performance_fee_recipient),
    managementFeeRecipient: optAddr(cfg.management_fee_recipient),
    totalAssets: BigInt(state.total_assets),
    totalSupply: BigInt(state.total_supply),
    withdrawableAssets: BigInt(state.withdrawable_assets),
    allocatedAssets: BigInt(state.allocated_assets),
    idleAssets: BigInt(state.idle_assets),
    lastIndexedBlock: BigInt(state.last_indexed_block),
    adapterPenalties:
      withdrawOpts && withdrawOpts.success
        ? withdrawOpts.data.data.adapter_penalties.map((p) => ({
            adapterAddress: getAddress(p.adapter_address),
            adapterKind: p.adapter_kind,
            forceDeallocatableAssets: BigInt(p.force_deallocatable_assets),
            penaltyRateRatio: wadToRatio(p.penalty_rate_wad),
          }))
        : [],
  };
}

/**
 * Reads direct target-chain deposit context for a Morpho Vault V2.
 * IMPORTANT (Morpho V2 spec): `maxDeposit()` on Vault V2 returns `0` by design!
 * Therefore V2 direct deposits do NOT fail on `maxDeposit === 0n`; capacity and enter-gate rules
 * are enforced via `simulateContract` immediately before signing.
 */
export async function readMorphoV2DepositContext(
  client: PublicClient,
  params: { vault: Address; account: Address; registryAsset?: string | null },
): Promise<DepositContext & { isDepositGated: boolean }> {
  const vault = getAddress(params.vault);
  const account = getAddress(params.account);
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });

  const asset = await client.readContract({ address: vault, abi: erc4626Abi, functionName: "asset", blockNumber });
  if (params.registryAsset && !isAddressEqual(getAddress(params.registryAsset), asset)) {
    throw new AssetMismatchError(params.registryAsset, asset);
  }

  const [assetDecimals, assetSymbol, shareDecimals, assetBalance, allowance, shareBalance, receiveSharesGate, receiveAssetsGate] =
    await Promise.all([
      client.readContract({ address: asset, abi: erc20Abi, functionName: "decimals", blockNumber }),
      client.readContract({ address: asset, abi: erc20Abi, functionName: "symbol", blockNumber }),
      client.readContract({ address: vault, abi: erc20Abi, functionName: "decimals", blockNumber }),
      client.readContract({ address: asset, abi: erc20Abi, functionName: "balanceOf", args: [account], blockNumber }),
      client.readContract({ address: asset, abi: erc20Abi, functionName: "allowance", args: [account, vault], blockNumber }),
      client.readContract({ address: vault, abi: erc4626Abi, functionName: "balanceOf", args: [account], blockNumber }),
      client.readContract({ address: vault, abi: vaultV2GateAbi, functionName: "receiveSharesGate", blockNumber }).catch(() => zeroAddress),
      client.readContract({ address: vault, abi: vaultV2GateAbi, functionName: "receiveAssetsGate", blockNumber }).catch(() => zeroAddress),
    ]);

  const isDepositGated = !isAddressEqual(receiveSharesGate, zeroAddress) || !isAddressEqual(receiveAssetsGate, zeroAddress);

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
    // V2 `maxDeposit` returns 0 by design; actual enter-gate / cap limits are verified by `simulateContract`.
    maxDeposit: isDepositGated ? 0n : maxUint256,
    shareBalance,
    positionAssets,
    blockNumber,
    isDepositGated,
  };
}

/**
 * Reads target-chain withdrawal context for a Morpho Vault V2.
 * IMPORTANT (Morpho V2 spec): `maxWithdraw()` and `maxRedeem()` return `0` on Vault V2 by design!
 * Available liquidity is derived from Morpho V2's `withdrawable_assets` state (or `positionAssets` fallback,
 * always verified onchain by `simulateContract` before signing).
 */
export async function readMorphoV2WithdrawContext(
  client: PublicClient,
  params: {
    vault: Address;
    account: Address;
    registryAsset?: string | null;
    withdrawableAssetsFromV2State?: bigint | null;
  },
): Promise<WithdrawContext> {
  const vault = getAddress(params.vault);
  const account = getAddress(params.account);
  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });

  const asset = await client.readContract({ address: vault, abi: erc4626Abi, functionName: "asset", blockNumber });
  if (params.registryAsset && !isAddressEqual(getAddress(params.registryAsset), asset)) {
    throw new AssetMismatchError(params.registryAsset, asset);
  }

  const [assetDecimals, assetSymbol, shareDecimals, shareBalance, totalAssets] = await Promise.all([
    client.readContract({ address: asset, abi: erc20Abi, functionName: "decimals", blockNumber }),
    client.readContract({ address: asset, abi: erc20Abi, functionName: "symbol", blockNumber }),
    client.readContract({ address: vault, abi: erc20Abi, functionName: "decimals", blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "balanceOf", args: [account], blockNumber }),
    client.readContract({ address: vault, abi: erc4626Abi, functionName: "totalAssets", blockNumber }),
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

  const reportedLiquidity = params.withdrawableAssetsFromV2State ?? totalAssets;
  const maxWithdraw = reportedLiquidity < positionAssets ? reportedLiquidity : positionAssets;

  return {
    asset,
    assetDecimals,
    assetSymbol,
    shareDecimals,
    shareBalance,
    positionAssets,
    maxWithdraw,
    maxRedeem: shareBalance,
    blockNumber,
  };
}

export const morphoV2Adapter = {
  kind: "morpho_v2" as const,
  fetchDetail: fetchMorphoV2Detail,
  readDepositContext(chainId: number, vault: Address, account: Address, registryAsset?: string | null) {
    return readMorphoV2DepositContext(getPublicClientForChain(chainId), {
      vault,
      account,
      registryAsset: registryAsset ?? null,
    });
  },
  readWithdrawContext(
    chainId: number,
    vault: Address,
    account: Address,
    registryAsset?: string | null,
    withdrawableAssetsFromV2State?: bigint | null,
  ) {
    return readMorphoV2WithdrawContext(getPublicClientForChain(chainId), {
      vault,
      account,
      registryAsset: registryAsset ?? null,
      withdrawableAssetsFromV2State: withdrawableAssetsFromV2State ?? null,
    });
  },
  planWithdraw(assets: bigint, ctx: Pick<WithdrawContext, "shareBalance" | "positionAssets" | "maxWithdraw">): WithdrawPlan {
    return planWithdraw(assets, ctx);
  },
  previewWithdrawCall(chainId: number, vault: Address, call: WithdrawCall): Promise<bigint> {
    return previewWithdrawCall(getPublicClientForChain(chainId), vault, call);
  },
  executeDeposit(params: ExecuteDepositParams): Promise<DepositResult> {
    return executeDeposit(params);
  },
  executeWithdraw(params: ExecuteWithdrawParams): Promise<WithdrawResult> {
    return executeWithdraw(params);
  },
};
