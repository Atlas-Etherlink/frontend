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
});
