import { describe, expect, it } from "vitest";
import { toAssetsDown, utilizationWad, WAD, wadToFraction } from "./math";

describe("morpho math", () => {
  it("converts shares to assets with Morpho virtual shares, rounding down", () => {
    // Live values for the mBASIS market at block 59,292,192: the vault holds all supply shares.
    const shares = 2_686_827_742_658_116_253n;
    expect(toAssetsDown(shares, 2_712_286_289_462n, shares)).toBe(2_712_286_289_461n);
    expect(toAssetsDown(0n, 100n, 100n)).toBe(0n);
  });

  it("computes utilization in WAD and handles empty markets", () => {
    expect(utilizationWad(90n, 100n)).toBe((WAD * 9n) / 10n);
    expect(utilizationWad(0n, 0n)).toBe(0n);
    expect(wadToFraction(915_000_000_000_000_000n)).toBe(0.915);
  });
});
