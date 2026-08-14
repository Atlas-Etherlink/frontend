"use client";

import { useQuery } from "@tanstack/react-query";
import React from "react";
import { getVaultOpportunities } from "../../api/get-vaults";
import { useVaultFilters } from "../../hooks/useVaultFilters";
import { VaultsFilterBar } from "./VaultsFilterBar";
import { VaultsPagination } from "./VaultsPagination";
import { VaultsTable } from "./VaultsTable";

interface VaultsExplorerProps {
  title?: string;
}

export function VaultsExplorer({ title = "Vaults" }: VaultsExplorerProps) {
  const vaultsQuery = useQuery({
    queryKey: ["atlas", "vaults", "v1"],
    queryFn: getVaultOpportunities,
  });

  const {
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
  } = useVaultFilters(vaultsQuery.data?.items ?? []);

  return (
    <section
      aria-labelledby="markets-heading"
      className="rounded-3xl border border-border bg-surface p-3 shadow-pill sm:p-5"
    >
      <VaultsFilterBar
        title={title}
        query={query}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        onSearchChange={handleSearchChange}
      />

      <VaultsTable
        vaults={paginatedVaults}
        isLoading={vaultsQuery.isLoading}
        isError={vaultsQuery.isError}
        onRetry={() => vaultsQuery.refetch()}
        sortKey={sortKey}
        sortDirection={sortDirection}
        onSort={handleSort}
      />

      {vaultsQuery.data && (
        <VaultsPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={sortedVaults.length}
          displayedItemsCount={paginatedVaults.length}
          onPageChange={setCurrentPage}
        />
      )}
    </section>
  );
}

export { VaultsExplorer as MarketsExplorer };
