"use client";

import { useMemo, useState } from "react";
import type { SortDirection, SortKey, VaultOpportunity } from "../types";
import { getCurator } from "../utils/vault-helpers";

export const ITEMS_PER_PAGE = 5;

export function useVaultFilters(vaults: VaultOpportunity[] = []) {
  const [query, setQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("apy");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);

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
      const searchable = [
        vault.name,
        vault.symbol,
        vault.asset?.symbol,
        vault.vault_address,
        vault.chain_network,
        vault.curator?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return !lowerQuery || searchable.includes(lowerQuery);
    });
  }, [query, vaults]);

  const sortedVaults = useMemo(() => {
    return [...filteredVaults].sort((a, b) => {
      let valA: string | number = 0;
      let valB: string | number = 0;

      switch (sortKey) {
        case "vault":
          valA = (a.name ?? a.symbol ?? a.vault_address).toLowerCase();
          valB = (b.name ?? b.symbol ?? b.vault_address).toLowerCase();
          break;
        case "deposits":
          valA = a.metrics.tvl_usd ?? -1;
          valB = b.metrics.tvl_usd ?? -1;
          break;
        case "liquidity":
          valA = a.metrics.liquidity_usd ?? -1;
          valB = b.metrics.liquidity_usd ?? -1;
          break;
        case "curator":
          valA = getCurator(a).name.toLowerCase();
          valB = getCurator(b).name.toLowerCase();
          break;
        case "apy":
          valA = a.metrics.net_apy ?? a.metrics.native_apy ?? -1;
          valB = b.metrics.net_apy ?? b.metrics.native_apy ?? -1;
          break;
      }

      if (valA < valB) return sortDirection === "asc" ? -1 : 1;
      if (valA > valB) return sortDirection === "asc" ? 1 : -1;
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
    sortedVaults,
    paginatedVaults,
    totalPages,
  };
}
