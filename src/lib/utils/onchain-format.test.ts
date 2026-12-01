import { describe, expect, it } from "vitest";
import { formatDuration, formatPercent, formatTokenAmount } from "./onchain-format";

describe("onchain formatters", () => {
  it("formats bigint token amounts with decimals and never guesses missing decimals", () => {
    expect(formatTokenAmount(3_015_866_431_048n, 6, "USDC")).toBe("3.02M USDC");
    expect(formatTokenAmount(1_500_000n, 6, "USDC", { compact: false })).toBe("1.5 USDC");
    expect(formatTokenAmount(1n, null, "USDC")).toBe("Unavailable");
  });

  it("formats durations and percentages", () => {
    expect(formatDuration(0n)).toBe("None (changes apply instantly)");
    expect(formatDuration(86_400n)).toBe("1 day");
    expect(formatDuration(3n * 86_400n + 4n * 3600n)).toBe("3 days 4 h");
    expect(formatPercent(0.915, 1)).toBe("91.5%");
  });
});
