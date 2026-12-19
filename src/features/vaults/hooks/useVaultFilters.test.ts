import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { VaultOpportunity } from "../types";
import { useVaultFilters } from "./useVaultFilters";

function vault(name: string, over: Partial<VaultOpportunity> & { net_apy?: number | null; tvl?: number | null } = {}): VaultOpportunity {
  const { net_apy = null, tvl = null, ...rest } = over;
  return {
    chain_id: 42793,
    vault_address: `0x${name}`,
    version: "v1.1",
    name,
    asset: { symbol: "USDC" },
    metrics: { net_apy, tvl_usd: tvl },
    eligible_for_review: true,
    ...rest,
  } as VaultOpportunity;
}

const vaults = [
  vault("a", { net_apy: 0.05, risk_tier: "standard" }),
  vault("b", { net_apy: null, risk_tier: "elevated" }),
  vault("c", { net_apy: 0.02, asset: { symbol: "WXTZ" }, risk_tier: "elevated" }),
];

describe("useVaultFilters", () => {
  it("sorts unavailable values last in both directions", () => {
    const { result } = renderHook(() => useVaultFilters(vaults));
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["a", "c", "b"]);
    act(() => result.current.handleSort("apy")); // same key toggles to asc
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["c", "a", "b"]);
  });

  it("filters by asset and risk tier and resets to page 1", () => {
    const { result } = renderHook(() => useVaultFilters(vaults));
    expect(result.current.assetOptions).toEqual(["USDC", "WXTZ"]);
    act(() => result.current.setAssetFilter("USDC"));
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["a", "b"]);
    act(() => result.current.setRiskFilter("elevated"));
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["b"]);
    expect(result.current.currentPage).toBe(1);
  });

  it("filters by pool version (v1.1, v2, midnight) and resets to page 1", () => {
    const mixed = [
      vault("v11", { version: "v1.1", net_apy: 0.04 }),
      vault("v2pool", { version: "v2", net_apy: 0.06 }),
      vault("mid", { version: "midnight", net_apy: 0.07 }),
    ];
    const { result } = renderHook(() => useVaultFilters(mixed));
    act(() => result.current.setVersionFilter("v1.1"));
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["v11"]);
    act(() => result.current.setVersionFilter("v2"));
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["v2pool"]);
    act(() => result.current.setVersionFilter("midnight"));
    expect(result.current.sortedVaults.map((v) => v.name)).toEqual(["mid"]);
    act(() => result.current.setVersionFilter(""));
    expect(result.current.sortedVaults).toHaveLength(3);
    expect(result.current.currentPage).toBe(1);
  });
});
