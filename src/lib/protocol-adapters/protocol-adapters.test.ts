import { describe, expect, it, vi } from "vitest";
import type { PublicClient } from "viem";
import {
  computeMidnightFixedApy,
  fetchMorphoV2Detail,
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

describe("fetchMorphoV2Detail", () => {
  it("parses the live Morpho REST v0 config shape (data.address and data.asset.address)", async () => {
    const vault = "0xcC4e96a59599A121014CB3351eaAc44020ACeD29";
    const asset = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/state")) {
        return new Response(
          JSON.stringify({
            data: {
              chain_id: 8453,
              address: vault,
              last_indexed_block: "72819969",
              total_assets: "8540754489103",
              total_supply: "8595603359595218311663194",
              withdrawable_assets: "1954354300335",
              allocated_assets: "8540754489103",
              idle_assets: "0",
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/withdrawal-options")) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(
        JSON.stringify({
          data: {
            chain_id: 8453,
            address: vault,
            version: "2.0",
            name: "Re7 Venice ecosystem USDC",
            symbol: "re7VeniceUSDC",
            asset: {
              address: asset,
              decimals: 6,
              name: "USD Coin",
              symbol: "USDC",
            },
            factory_address: "0x4501125508079A99ebBebCE205DeC9593C2b5857",
            owner: "0xa58f41ddFD3E8e601349DbF5ac0213F614150f0f",
            curator: "0xa58f41ddFD3E8e601349DbF5ac0213F614150f0f",
            performance_fee_wad: "100000000000000000",
            management_fee_wad: null,
            performance_fee_recipient: "0x93db2e90F8B2b073010B425f9350202330bd923E",
            management_fee_recipient: null,
          },
        }),
        { status: 200 },
      );
    });

    try {
      const detail = await fetchMorphoV2Detail(8453, vault);
      expect(detail.vaultAddress).toBe(vault);
      expect(detail.assetAddress).toBe(asset);
      expect(detail.withdrawableAssets).toBe(1954354300335n);
      expect(detail.allocatedAssets).toBe(8540754489103n);
      expect(detail.idleAssets).toBe(0n);
      expect(detail.performanceFeeRatio).toBeCloseTo(0.1, 6);
      expect(detail.managementFeeRatio).toBeNull();
      expect(detail.lastIndexedBlock).toBe(72819969n);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
