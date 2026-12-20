import { getAddress, isAddressEqual, zeroAddress, type Address, type Hex, type PublicClient } from "viem";
import { erc20MetadataAbi, irmAbi, metaMorphoV11Abi, morphoCoreAbi } from "./abis";
import { borrowRatePerSecToApy, computeMarketSupplyApy, minBigint, toAssetsDown, utilizationWad, wadToFraction } from "./math";

export interface TokenInfo {
  address: Address;
  /** Null when the token does not answer `symbol()`. Never guessed. */
  symbol: string | null;
  decimals: number | null;
}

export interface PendingValue<T> {
  value: T;
  /** Unix seconds when the change can be accepted. */
  validAt: bigint;
}

export interface VaultMarketState {
  id: Hex;
  loanToken: Address;
  /** Null for the idle market (no collateral, no oracle). */
  collateral: TokenInfo | null;
  oracle: Address | null;
  irm: Address;
  lltvWad: bigint;
  /** Assets the vault supplies to this market. */
  vaultAssets: bigint;
  marketSupply: bigint;
  marketBorrow: bigint;
  /** Supply minus borrow: what the market can pay out right now. */
  marketLiquidity: bigint;
  utilizationWad: bigint;
  /** Part of the vault's assets in this market that can be withdrawn now. */
  withdrawableNow: bigint;
  cap: bigint;
  enabled: boolean;
  /** Non-zero when the market is scheduled for removal (unix seconds). */
  removableAt: bigint;
  pendingCap: PendingValue<bigint> | null;
  inSupplyQueue: boolean;
  isIdle: boolean;
  /** Annualized borrow APY from the market's IRM at `blockNumber`, or null for idle/unreadable markets. */
  borrowApy?: number | null | undefined;
  /** Annualized supply APY earned by lenders in this market at `blockNumber`, or null for idle/unreadable markets. */
  supplyApy?: number | null | undefined;
}

export interface VaultOnchainState {
  blockNumber: bigint;
  vault: Address;
  morpho: Address;
  asset: TokenInfo;
  shareSymbol: string | null;
  totalAssets: bigint;
  /** Sum of `withdrawableNow` across the withdraw queue. */
  liquidAssets: bigint;
  /** Asset-weighted onchain supply APY before the vault performance fee, at `blockNumber`. */
  nativeApy?: number | null | undefined;
  /** Asset-weighted onchain supply APY net of the vault's `feeWad`, at `blockNumber`. */
  netApy?: number | null | undefined;
  owner: Address;
  /** Null when the role is unset (zero address). */
  curator: Address | null;
  guardian: Address | null;
  feeRecipient: Address | null;
  feeWad: bigint;
  timelockSeconds: bigint;
  pendingTimelock: PendingValue<bigint> | null;
  pendingGuardian: PendingValue<Address> | null;
  /** Markets in withdraw-queue order. */
  markets: VaultMarketState[];
}

export class VaultIdentityError extends Error {}

const orNull = (address: Address): Address | null => (isAddressEqual(address, zeroAddress) ? null : address);

async function readTokens(client: PublicClient, addresses: Address[], blockNumber: bigint): Promise<Map<string, TokenInfo>> {
  const unique = [...new Set(addresses.map((a) => getAddress(a)))];
  const results = await client.multicall({
    blockNumber,
    allowFailure: true,
    contracts: unique.flatMap((address) => [
      { address, abi: erc20MetadataAbi, functionName: "symbol" } as const,
      { address, abi: erc20MetadataAbi, functionName: "decimals" } as const,
    ]),
  });
  const map = new Map<string, TokenInfo>();
  unique.forEach((address, i) => {
    const symbol = results[i * 2];
    const decimals = results[i * 2 + 1];
    map.set(address, {
      address,
      symbol: symbol?.status === "success" ? (symbol.result as string) : null,
      decimals: decimals?.status === "success" ? Number(decimals.result) : null,
    });
  });
  return map;
}

/**
 * Reads a MetaMorpho V1.1 vault and its markets at one block. Every value comes from the chain.
 * Throws `VaultIdentityError` when the vault does not point at the expected Morpho core.
 */
export async function readVaultOnchain(
  client: PublicClient,
  vaultAddress: Address,
  expectedMorpho: Address,
): Promise<VaultOnchainState> {
  const vault = getAddress(vaultAddress);
  const blockNumber = await client.getBlockNumber();
  const v = <const F extends string>(functionName: F) => ({ address: vault, abi: metaMorphoV11Abi, functionName }) as const;

  const [
    owner,
    curator,
    guardian,
    timelock,
    fee,
    feeRecipient,
    morpho,
    asset,
    totalAssets,
    supplyQueueLength,
    withdrawQueueLength,
    pendingTimelock,
    pendingGuardian,
  ] = await client.multicall({
    blockNumber,
    allowFailure: false,
    contracts: [
      v("owner"),
      v("curator"),
      v("guardian"),
      v("timelock"),
      v("fee"),
      v("feeRecipient"),
      v("MORPHO"),
      v("asset"),
      v("totalAssets"),
      v("supplyQueueLength"),
      v("withdrawQueueLength"),
      v("pendingTimelock"),
      v("pendingGuardian"),
    ],
  });

  if (!isAddressEqual(morpho, expectedMorpho)) {
    throw new VaultIdentityError(`Vault ${vault} points at Morpho ${morpho}, not the official core ${expectedMorpho}.`);
  }

  const shareSymbolResult = await client
    .readContract({ address: vault, abi: metaMorphoV11Abi, functionName: "symbol", blockNumber })
    .catch(() => null);

  const queueCalls = [
    ...Array.from({ length: Number(withdrawQueueLength) }, (_, i) => ({
      address: vault,
      abi: metaMorphoV11Abi,
      functionName: "withdrawQueue" as const,
      args: [BigInt(i)] as const,
    })),
    ...Array.from({ length: Number(supplyQueueLength) }, (_, i) => ({
      address: vault,
      abi: metaMorphoV11Abi,
      functionName: "supplyQueue" as const,
      args: [BigInt(i)] as const,
    })),
  ];
  const queueIds = (await client.multicall({ blockNumber, allowFailure: false, contracts: queueCalls })) as Hex[];
  const withdrawQueue = queueIds.slice(0, Number(withdrawQueueLength));
  const supplyQueue = new Set(queueIds.slice(Number(withdrawQueueLength)));

  const perMarket = await client.multicall({
    blockNumber,
    allowFailure: false,
    contracts: withdrawQueue.flatMap((id) => [
      { address: morpho, abi: morphoCoreAbi, functionName: "idToMarketParams", args: [id] } as const,
      { address: morpho, abi: morphoCoreAbi, functionName: "market", args: [id] } as const,
      { address: morpho, abi: morphoCoreAbi, functionName: "position", args: [id, vault] } as const,
      { address: vault, abi: metaMorphoV11Abi, functionName: "config", args: [id] } as const,
      { address: vault, abi: metaMorphoV11Abi, functionName: "pendingCap", args: [id] } as const,
    ]),
  });

  type Params = readonly [Address, Address, Address, Address, bigint];
  type Market = readonly [bigint, bigint, bigint, bigint, bigint, bigint];
  type Position = readonly [bigint, bigint, bigint];
  type Config = readonly [bigint, boolean, bigint];
  type Pending = readonly [bigint, bigint];

  const raw = withdrawQueue.map((id, i) => {
    const base = i * 5;
    return {
      id,
      params: perMarket[base] as unknown as Params,
      market: perMarket[base + 1] as unknown as Market,
      position: perMarket[base + 2] as unknown as Position,
      config: perMarket[base + 3] as unknown as Config,
      pendingCap: perMarket[base + 4] as unknown as Pending,
    };
  });

  const collaterals = raw.map((m) => m.params[1]).filter((a) => !isAddressEqual(a, zeroAddress));
  const tokens = await readTokens(client, [asset, ...collaterals], blockNumber);

  // Read `borrowRateView` from each active market's IRM at the exact same `blockNumber`.
  const irmResults = await client.multicall({
    blockNumber,
    allowFailure: true,
    contracts: raw.map(({ params, market }) => ({
      address: isAddressEqual(params[3], zeroAddress) ? morpho : params[3],
      abi: irmAbi,
      functionName: "borrowRateView" as const,
      args: [
        {
          loanToken: params[0],
          collateralToken: params[1],
          oracle: params[2],
          irm: params[3],
          lltv: params[4],
        },
        {
          totalSupplyAssets: market[0],
          totalSupplyShares: market[1],
          totalBorrowAssets: market[2],
          totalBorrowShares: market[3],
          lastUpdate: market[4],
          fee: market[5],
        },
      ] as const,
    })),
  });

  const markets: VaultMarketState[] = raw.map(({ id, params, market, position, config, pendingCap }, idx) => {
    const [loanToken, collateralToken, oracle, irm, lltv] = params;
    const [totalSupplyAssets, totalSupplyShares, totalBorrowAssets, , , marketFee] = market;
    const vaultAssets = toAssetsDown(position[0], totalSupplyAssets, totalSupplyShares);
    const marketLiquidity = totalSupplyAssets > totalBorrowAssets ? totalSupplyAssets - totalBorrowAssets : 0n;
    const isIdle = isAddressEqual(collateralToken, zeroAddress);
    const irmRes = irmResults[idx];
    const ratePerSec =
      !isIdle && !isAddressEqual(irm, zeroAddress) && irmRes?.status === "success" ? (irmRes.result as bigint) : null;
    const borrowApy = ratePerSec !== null ? borrowRatePerSecToApy(ratePerSec) : null;
    const supplyApy =
      ratePerSec !== null
        ? computeMarketSupplyApy({
            borrowRatePerSecondWad: ratePerSec,
            marketSupply: totalSupplyAssets,
            marketBorrow: totalBorrowAssets,
            marketFeeWad: marketFee,
          })
        : isIdle
          ? 0
          : null;
    return {
      id,
      loanToken,
      collateral: isIdle ? null : (tokens.get(getAddress(collateralToken)) ?? null),
      oracle: orNull(oracle),
      irm,
      lltvWad: lltv,
      vaultAssets,
      marketSupply: totalSupplyAssets,
      marketBorrow: totalBorrowAssets,
      marketLiquidity,
      utilizationWad: utilizationWad(totalBorrowAssets, totalSupplyAssets),
      withdrawableNow: minBigint(vaultAssets, marketLiquidity),
      cap: config[0],
      enabled: config[1],
      removableAt: config[2],
      pendingCap: pendingCap[1] > 0n ? { value: pendingCap[0], validAt: pendingCap[1] } : null,
      inSupplyQueue: supplyQueue.has(id),
      isIdle,
      borrowApy,
      supplyApy,
    };
  });

  let nativeApy: number | null = null;
  let netApy: number | null = null;
  if (totalAssets === 0n) {
    nativeApy = 0;
    netApy = 0;
  } else {
    const activeWithVaultAssets = markets.filter((m) => m.vaultAssets > 0n && !m.isIdle);
    if (activeWithVaultAssets.every((m) => m.supplyApy !== null && m.supplyApy !== undefined)) {
      const totalNum = Number(totalAssets);
      const weighted = activeWithVaultAssets.reduce(
        (acc, m) => acc + (m.supplyApy ?? 0) * (Number(m.vaultAssets) / totalNum),
        0,
      );
      nativeApy = weighted;
      netApy = weighted * (1 - wadToFraction(fee));
    }
  }

  const [pendingTimelockValue, pendingTimelockValidAt] = pendingTimelock;
  const [pendingGuardianValue, pendingGuardianValidAt] = pendingGuardian;

  return {
    blockNumber,
    vault,
    morpho,
    asset: tokens.get(getAddress(asset)) ?? { address: asset, symbol: null, decimals: null },
    shareSymbol: shareSymbolResult,
    totalAssets,
    liquidAssets: markets.reduce((sum, m) => sum + m.withdrawableNow, 0n),
    nativeApy,
    netApy,
    owner,
    curator: orNull(curator),
    guardian: orNull(guardian),
    feeRecipient: orNull(feeRecipient),
    feeWad: fee,
    timelockSeconds: timelock,
    pendingTimelock: pendingTimelockValidAt > 0n ? { value: pendingTimelockValue, validAt: pendingTimelockValidAt } : null,
    pendingGuardian: pendingGuardianValidAt > 0n ? { value: pendingGuardianValue, validAt: pendingGuardianValidAt } : null,
    markets,
  };
}
