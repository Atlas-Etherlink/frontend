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

const SECONDS_PER_YEAR = 31_536_000;
const WAD_FLOAT = 1e18;

/**
 * Converts a Morpho IIrm `borrowRateView` per-second WAD rate into continuous compound borrow APY.
 * Display metric only, never used for transaction calldata.
 */
export function borrowRatePerSecToApy(ratePerSecondWad: bigint): number {
  if (ratePerSecondWad <= 0n) return 0;
  const annualRate = (Number(ratePerSecondWad) / WAD_FLOAT) * SECONDS_PER_YEAR;
  if (!Number.isFinite(annualRate) || annualRate > 10) return 0;
  return Math.expm1(annualRate);
}

/**
 * Computes supply APY of a Morpho Blue market from its per-second borrow rate, total supply/borrow, and market fee.
 */
export function computeMarketSupplyApy(params: {
  borrowRatePerSecondWad: bigint;
  marketSupply: bigint;
  marketBorrow: bigint;
  marketFeeWad: bigint;
}): number {
  const { borrowRatePerSecondWad, marketSupply, marketBorrow, marketFeeWad } = params;
  if (borrowRatePerSecondWad <= 0n || marketSupply <= 0n || marketBorrow <= 0n) return 0;
  const borrowApy = borrowRatePerSecToApy(borrowRatePerSecondWad);
  const utilization = Math.min(1, Number(marketBorrow) / Number(marketSupply));
  const marketFee = Math.min(1, Math.max(0, Number(marketFeeWad) / WAD_FLOAT));
  return borrowApy * utilization * (1 - marketFee);
}
