import { describe, expect, it } from "vitest";
import { computePortfolioSummary, deriveUsdPriceFromCatalog } from "./portfolio-math";

describe("portfolio-math", () => {
  it("computes USD totals, weighted APY, and earnings when all positions are priced", () => {
    const summary = computePortfolioSummary([
      { amount: 1000, symbol: "USDC", netApy: 0.08, usdPricePerToken: 1 },
      { amount: 3000, symbol: "USDC", netApy: 0.04, usdPricePerToken: 1 },
    ]);
    expect(summary.positionCount).toBe(2);
    expect(summary.totalUsd).toBe(4000);
    expect(summary.weightedNetApy).toBeCloseTo(0.05, 6);
    expect(summary.estAnnualEarningsUsd).toBeCloseTo(200, 6);
    expect(summary.estMonthlyEarningsUsd).toBeCloseTo(200 / 12, 6);
    expect(summary.estEarningsBySymbol[0]).toEqual({
      symbol: "USDC",
      annual: 200,
      monthly: 200 / 12,
    });
  });

  it("keeps totalUsd strictly null when any position lacks a verified USD price", () => {
    const summary = computePortfolioSummary([
      { amount: 1000, symbol: "USDC", netApy: 0.05, usdPricePerToken: 1 },
      { amount: 1000, symbol: "USDC", netApy: 0.01, usdPricePerToken: null },
    ]);
    expect(summary.totalUsd).toBeNull();
    expect(summary.estAnnualEarningsUsd).toBeNull();
    // Same symbol fallback still computes accurate weighted APY and token earnings
    expect(summary.weightedNetApy).toBeCloseTo(0.03, 6);
    expect(summary.estEarningsBySymbol[0]?.annual).toBeCloseTo(60, 6);
  });

  it("derives catalog USD price safely and rejects missing or zero denominators", () => {
    expect(deriveUsdPriceFromCatalog(8_500_000, 8_500_000)).toBeCloseTo(1, 6);
    expect(deriveUsdPriceFromCatalog(null, 1000)).toBeNull();
    expect(deriveUsdPriceFromCatalog(1000, 0)).toBeNull();
  });
});
