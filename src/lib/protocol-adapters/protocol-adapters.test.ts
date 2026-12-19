import { describe, expect, it, vi } from "vitest";
import type { PublicClient } from "viem";
import {
  computeMidnightFixedApy,
  readMorphoV2WithdrawContext,
  resolveProtocolAdapterKind,
} from "./index";

describe("resolveProtocolAdapterKind", () => {
  it("strictly separates V1.1, V2, and Midnight adapters", () => {
    expect(resolveProtocolAdapterKind({ chain_id: 42793, version: "v1.1" })).toBe("morpho_v1_1");
    expect(resolveProtocolAdapterKind({ chain_id: 8453, version: "v2" })).toBe("morpho_v2");
    expect(resolveProtocolAdapterKind({ chain_id: 1, version: "midnight" })).toBe("morpho_midnight");
    expect(() => resolveProtocolAdapterKind({ chain_id: 8453, version: "v1.1" })).toThrow(/Unsupported/);
  });
});

describe("computeMidnightFixedApy", () => {
  it("computes annualized simple yield from zero-coupon WAD price and rejects expired/par prices", () => {
    const now = 1_700_000_000;
    const maturity = now + 90 * 86400;
    const apy = computeMidnightFixedApy("985000000000000000", maturity, now);
    expect(apy).not.toBeNull();
    expect(apy!).toBeGreaterThan(0.05);
    expect(apy!).toBeLessThan(0.07);

    expect(computeMidnightFixedApy("1000000000000000000", maturity, now)).toBeNull();
    expect(computeMidnightFixedApy("985000000000000000", now - 10, now)).toBeNull();
  });
});

describe("readMorphoV2WithdrawContext", () => {
  it("derives withdrawable liquidity from V2 state instead of V2 maxWithdraw() == 0", async () => {
    const vault = "0x050cE30b927Da55177A4914EC73480238BAD56f0";
    const asset = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
    const account = "0x00000000000000000000000000000000000000Aa";

    const fakeClient = {
      getBlockNumber: vi.fn().mockResolvedValue(123456n),
      readContract: vi.fn().mockImplementation(async ({ functionName }: { functionName: string }) => {
        switch (functionName) {
          case "asset":
            return asset;
          case "decimals":
            return 6;
          case "symbol":
            return "USDC";
          case "balanceOf":
            return 500_000_000n;
          case "totalAssets":
            return 10_000_000_000n;
          case "convertToAssets":
            return 520_000_000n;
          default:
            throw new Error(`Unexpected function ${functionName}`);
        }
      }),
    } as unknown as PublicClient;

    const ctx = await readMorphoV2WithdrawContext(fakeClient, {
      vault,
      account,
      registryAsset: asset,
      withdrawableAssetsFromV2State: 300_000_000n,
    });

    expect(ctx.positionAssets).toBe(520_000_000n);
    expect(ctx.maxWithdraw).toBe(300_000_000n);
    expect(ctx.maxRedeem).toBe(500_000_000n);
  });
});
