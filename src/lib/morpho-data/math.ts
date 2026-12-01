/** Morpho's fixed-point unit for LLTV, fees, and utilization. */
export const WAD = 10n ** 18n;

// Morpho SharesMathLib: virtual shares and assets protect against share inflation.
const VIRTUAL_SHARES = 10n ** 6n;
const VIRTUAL_ASSETS = 1n;

/** Converts supply shares to assets, rounding down (SharesMathLib.toAssetsDown). */
export function toAssetsDown(shares: bigint, totalAssets: bigint, totalShares: bigint): bigint {
  return (shares * (totalAssets + VIRTUAL_ASSETS)) / (totalShares + VIRTUAL_SHARES);
}

/** Borrowed / supplied, in WAD. Zero when nothing is supplied. */
export function utilizationWad(totalBorrow: bigint, totalSupply: bigint): bigint {
  return totalSupply === 0n ? 0n : (totalBorrow * WAD) / totalSupply;
}

/** WAD value to a JavaScript fraction (0.915 for 91.5%). Display only, never for amounts. */
export function wadToFraction(value: bigint): number {
  return Number((value * 1_000_000n) / WAD) / 1_000_000;
}

export function minBigint(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}
