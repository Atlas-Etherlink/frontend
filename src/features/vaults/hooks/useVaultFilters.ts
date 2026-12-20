"use client";

import { useMemo, useState } from "react";
import type { PoolVersionFilter, RiskTier, SortDirection, SortKey, VaultOpportunity } from "../types";
import { getCurator } from "../utils/vault-helpers";

export const ITEMS_PER_PAGE = 20;

function matchesVersionFilter(vault: VaultOpportunity, filter: PoolVersionFilter): boolean {
  if (!filter) return true;
  if (filter === "v1.1") return vault.version === "v1.1" || vault.version === "v1";
  if (filter === "midnight") return vault.version === "midnight" || vault.metrics.has_midnight_adapter === true;
  return vault.version === filter;
}

export function useVaultFilters(vaults: VaultOpportunity[] = []) {
  const [query, setQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("apy");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [assetFilter, setAssetFilterState] = useState<string>("");
  const [curatorFilter, setCuratorFilterState] = useState<string>("");
  const [riskFilter, setRiskFilterState] = useState<RiskTier | "">("");
  const [versionFilter, setVersionFilterState] = useState<PoolVersionFilter>("");
  const [chainFilter, setChainFilterState] = useState<number | "">("");

  const setAssetFilter = (value: string) => {
    setAssetFilterState(value);
    setCurrentPage(1);
  };
  const setCuratorFilter = (value: string) => {
    setCuratorFilterState(value);
    setCurrentPage(1);
  };
  const setRiskFilter = (value: RiskTier | "") => {
    setRiskFilterState(value);
    setCurrentPage(1);
  };
  const setVersionFilter = (value: PoolVersionFilter) => {
    setVersionFilterState(value);
    setCurrentPage(1);
  };
  const setChainFilter = (value: number | "") => {
    setChainFilterState(value);
    setCurrentPage(1);
  };

  const chainOptions = useMemo(
    () => Array.from(new Set(vaults.map((v) => v.chain_id))).sort((a, b) => a - b),
    [vaults],
  );

  const assetOptions = useMemo(
    () => Array.from(new Set(vaults.map((v) => v.asset?.symbol).filter((s): s is string => !!s))).sort(),
    [vaults],
  );

  const curatorOptions = useMemo(() => {
    const names = new Set<string>();
    for (const v of vaults) {
      const c = getCurator(v);
      if (c.known) names.add(c.name);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [vaults]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("desc");
    }
  };

  const handleSearchChange = (value: string) => {
    setQuery(value);
    setCurrentPage(1);
  };

  const filteredVaults = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    return vaults.filter((vault) => {
      if (assetFilter && vault.asset?.symbol !== assetFilter) return false;
      if (curatorFilter && getCurator(vault).name !== curatorFilter) return false;
      if (riskFilter && vault.risk_tier !== riskFilter) return false;
      if (chainFilter !== "" && vault.chain_id !== chainFilter) return false;
      if (!matchesVersionFilter(vault, versionFilter)) return false;
      const searchable = [
        vault.name,
        vault.symbol,
        vault.version,
        vault.asset?.symbol,
        vault.vault_address,
        vault.chain_network,
        vault.curator?.name,
        ...(vault.exposure ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return !lowerQuery || searchable.includes(lowerQuery);
    });
  }, [query, vaults, assetFilter, curatorFilter, riskFilter, versionFilter, chainFilter]);

  const sortedVaults = useMemo(() => {
    const dir = sortDirection === "asc" ? 1 : -1;
    const value = (v: VaultOpportunity): string | number | null => {
      switch (sortKey) {
        case "vault":
          return (v.name ?? v.symbol ?? v.vault_address).toLowerCase();
        case "deposits":
          return v.metrics.tvl_usd ?? v.metrics.total_assets_tokens ?? null;
        case "liquidity":
          return v.metrics.liquidity_usd ?? v.metrics.liquidity_tokens ?? null;
        case "curator": {
          const c = getCurator(v);
          return c.known ? c.name.toLowerCase() : null;
        }
        case "apy":
          return v.metrics.net_apy ?? v.metrics.native_apy ?? null;
      }
    };
    return [...filteredVaults].sort((a, b) => {
      const valA = value(a);
      const valB = value(b);
      if (valA === null && valB === null) return 0;
      if (valA === null) return 1;
      if (valB === null) return -1;
      if (valA < valB) return -dir;
      if (valA > valB) return dir;
      return 0;
    });
  }, [filteredVaults, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedVaults.length / ITEMS_PER_PAGE));
  const paginatedVaults = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedVaults.slice(start, start + ITEMS_PER_PAGE);
  }, [sortedVaults, currentPage]);

  return {
    query,
    isSearchOpen,
    setIsSearchOpen,
    sortKey,
    sortDirection,
    currentPage,
    setCurrentPage,
    handleSort,
    handleSearchChange,
    assetFilter,
    setAssetFilter,
    curatorFilter,
    setCuratorFilter,
    riskFilter,
    setRiskFilter,
    versionFilter,
    setVersionFilter,
    chainFilter,
    setChainFilter,
    chainOptions,
    assetOptions,
    curatorOptions,
    sortedVaults,
    paginatedVaults,
    totalPages,
  };
}
