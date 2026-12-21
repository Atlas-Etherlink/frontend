export interface PortfolioSummaryInput {
  amount: number;
  symbol: string;
  netApy: number | null;
  /** Verified USD value per 1 token unit (e.g. from `tvl_usd / total_assets_tokens`), or null when unpriced. */
  usdPricePerToken: number | null;
}

export interface TokenEarningsEstimate {
  symbol: string;
  annual: number;
  monthly: number;
}

export interface PortfolioSummary {
  positionCount: number;
  /** Strictly null unless EVERY active position has a verified USD price. Never invents $0.00. */
  totalUsd: number | null;
  weightedNetApy: number | null;
  estAnnualEarningsUsd: number | null;
  estMonthlyEarningsUsd: number | null;
  estEarningsBySymbol: TokenEarningsEstimate[];
}

export function deriveUsdPriceFromCatalog(
  tvlUsd: number | null | undefined,
  totalAssetsTokens: number | null | undefined,
): number | null {
  if (
    typeof tvlUsd !== "number" ||
    typeof totalAssetsTokens !== "number" ||
    !Number.isFinite(tvlUsd) ||
    !Number.isFinite(totalAssetsTokens) ||
    tvlUsd <= 0 ||
    totalAssetsTokens <= 0
  ) {
    return null;
  }
  return tvlUsd / totalAssetsTokens;
}

export function computePortfolioSummary(positions: PortfolioSummaryInput[]): PortfolioSummary {
  const positionCount = positions.length;
  if (positionCount === 0) {
    return {
      positionCount: 0,
      totalUsd: null,
      weightedNetApy: null,
      estAnnualEarningsUsd: null,
      estMonthlyEarningsUsd: null,
      estEarningsBySymbol: [],
    };
  }

  let allPriced = true;
  let totalUsd = 0;
  let apyWeightedNum = 0;
  let apyWeightedDen = 0;

  // Fallback weighting by raw token amount when USD prices are unavailable and all tokens share one symbol.
  const uniqueSymbols = new Set(positions.map((p) => p.symbol.toUpperCase()));
  let tokenWeightNum = 0;
  let tokenWeightDen = 0;

  const earningsMap = new Map<string, number>();

  for (const pos of positions) {
    if (pos.amount <= 0 || !Number.isFinite(pos.amount)) continue;

    if (pos.usdPricePerToken !== null && Number.isFinite(pos.usdPricePerToken) && pos.usdPricePerToken > 0) {
      const posUsd = pos.amount * pos.usdPricePerToken;
      totalUsd += posUsd;
      if (pos.netApy !== null && Number.isFinite(pos.netApy)) {
        apyWeightedNum += posUsd * pos.netApy;
        apyWeightedDen += posUsd;
      }
    } else {
      allPriced = false;
    }

    if (pos.netApy !== null && Number.isFinite(pos.netApy)) {
      const annualTokens = pos.amount * pos.netApy;
      earningsMap.set(pos.symbol, (earningsMap.get(pos.symbol) ?? 0) + annualTokens);
      if (uniqueSymbols.size === 1) {
        tokenWeightNum += pos.amount * pos.netApy;
        tokenWeightDen += pos.amount;
      }
    }
  }

  const finalTotalUsd = allPriced && totalUsd > 0 ? totalUsd : null;
  const weightedNetApy =
    allPriced && apyWeightedDen > 0
      ? apyWeightedNum / apyWeightedDen
      : uniqueSymbols.size === 1 && tokenWeightDen > 0
        ? tokenWeightNum / tokenWeightDen
        : null;

  const estAnnualEarningsUsd =
    finalTotalUsd !== null && weightedNetApy !== null ? finalTotalUsd * weightedNetApy : null;
  const estMonthlyEarningsUsd =
    estAnnualEarningsUsd !== null ? estAnnualEarningsUsd / 12 : null;

  const estEarningsBySymbol: TokenEarningsEstimate[] = Array.from(earningsMap.entries())
    .filter(([, annual]) => annual > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([symbol, annual]) => ({ symbol, annual, monthly: annual / 12 }));

  return {
    positionCount,
    totalUsd: finalTotalUsd,
    weightedNetApy,
    estAnnualEarningsUsd,
    estMonthlyEarningsUsd,
    estEarningsBySymbol,
  };
}
