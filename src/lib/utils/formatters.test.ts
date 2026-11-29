import { describe, expect, it } from "vitest";
import {
  formatApy,
  formatCurrency,
  formatNativeAmount,
  formatPillUsd,
  formatUsdOrUnavailable,
  shortAddress,
} from "./formatters";

describe("formatters utility", () => {
  describe("formatPillUsd", () => {
    it("formats null and undefined as $0.00", () => {
      expect(formatPillUsd(null)).toBe("$0.00");
      expect(formatPillUsd(undefined)).toBe("$0.00");
    });

    it("formats compact currency values correctly", () => {
      expect(formatPillUsd(1250000)).toBe("$1.25M");
      expect(formatPillUsd(500)).toBe("$500.00");
    });
  });

  describe("formatUsdOrUnavailable", () => {
    it("never shows missing data as zero", () => {
      expect(formatUsdOrUnavailable(null)).toBe("Unavailable");
      expect(formatUsdOrUnavailable(undefined)).toBe("Unavailable");
      expect(formatUsdOrUnavailable(Number.NaN)).toBe("Unavailable");
      expect(formatUsdOrUnavailable(0)).toBe("$0.00");
      expect(formatUsdOrUnavailable(3_015_818)).toBe("$3.02M");
    });
  });

  describe("formatCurrency", () => {
    it("formats values with standard precision", () => {
      expect(formatCurrency(1234.56)).toBe("$1,234.56");
      expect(formatCurrency(null)).toBe("$0.00");
    });
  });

  describe("formatNativeAmount", () => {
    it("formats native token quantities with magnitude suffixes", () => {
      expect(formatNativeAmount(null, "USDC")).toBe("—");
      expect(formatNativeAmount(0, "USDC")).toBe("0.00 USDC");
      expect(formatNativeAmount(1500, "USDC")).toBe("1.50K USDC");
      expect(formatNativeAmount(2500000, "ETH")).toBe("2.50M ETH");
      expect(formatNativeAmount(3100000000, "WBTC")).toBe("3.10B WBTC");
    });
  });

  describe("formatApy", () => {
    it("formats percentages correctly", () => {
      expect(formatApy(0.045)).toBe("4.5%");
      expect(formatApy(0.0412)).toBe("4.12%");
      expect(formatApy(null)).toBe("Unavailable");
      expect(formatApy(undefined)).toBe("Unavailable");
    });
  });

  describe("shortAddress", () => {
    it("truncates EVM addresses accurately", () => {
      expect(shortAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe("0x1234…5678");
      expect(shortAddress("")).toBe("");
    });
  });
});
