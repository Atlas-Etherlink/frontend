"use client";

import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useMemo } from "react";
import { getCrossChainOpportunities, getVaultOpportunities } from "../../api/get-vaults";
import { useVaultFilters } from "../../hooks/useVaultFilters";
import type { VaultOpportunity } from "../../types";
import { VaultsFilterBar } from "./VaultsFilterBar";
import { VaultsPagination } from "./VaultsPagination";
import { VaultsTable } from "./VaultsTable";

type ExplorerSource = "unified" | "approved" | "crossChain";

interface VaultsExplorerProps {
  title?: string;
  source?: ExplorerSource;
  onTotalDepositsChange?: ((totalUsd: number | null) => void) | undefined;
}

export function VaultsExplorer({
  title = "Vaults",
  source = "unified",
  onTotalDepositsChange,
}: VaultsExplorerProps) {
  const isUnified = source === "unified";
  const isApproved = source === "approved";
  const isCrossChain = source === "crossChain";

  const approvedQuery = useQuery({
    queryKey: ["atlas", "vaults", "v1"],
    queryFn: getVaultOpportunities,
    enabled: isUnified || isApproved,
  });

  const opportunitiesQuery = useQuery({
    queryKey: ["atlas", "opportunities", "v1"],
    queryFn: getCrossChainOpportunities,
    enabled: isUnified || isCrossChain,
  });

  const combinedItems = useMemo<VaultOpportunity[]>(() => {
    if (isApproved) return approvedQuery.data?.items ?? [];
    if (isCrossChain) return opportunitiesQuery.data?.items ?? [];
    const seen = new Set<string>();
    const merged: VaultOpportunity[] = [];
    for (const v of [...(approvedQuery.data?.items ?? []), ...(opportunitiesQuery.data?.items ?? [])]) {
      const key = `${v.chain_id}:${v.vault_address.toLowerCase()}:${v.version}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(v);
    }
    return merged;
  }, [isApproved, isCrossChain, approvedQuery.data, opportunitiesQuery.data]);

  const totalDepositsUsd = useMemo(() => {
    let sum = 0;
    let found = false;
    for (const v of combinedItems) {
      const usd = v.metrics.tvl_usd;
      if (typeof usd === "number" && Number.isFinite(usd) && usd > 0) {
        sum += usd;
        found = true;
      }
    }
    return found ? sum : null;
  }, [combinedItems]);

  useEffect(() => {
    onTotalDepositsChange?.(totalDepositsUsd);
  }, [onTotalDepositsChange, totalDepositsUsd]);

  const isLoading = isUnified
    ? approvedQuery.isLoading && opportunitiesQuery.isLoading
    : isApproved
      ? approvedQuery.isLoading
      : opportunitiesQuery.isLoading;

  const isError = isUnified
    ? approvedQuery.isError && opportunitiesQuery.isError && combinedItems.length === 0
    : isApproved
      ? approvedQuery.isError && !approvedQuery.data
      : opportunitiesQuery.isError && !opportunitiesQuery.data;

  const handleRetry = () => {
    if (isUnified || isApproved) approvedQuery.refetch();
    if (isUnified || isCrossChain) opportunitiesQuery.refetch();
  };

  const {
    query,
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
  } = useVaultFilters(combinedItems);

  const hasData = isUnified
    ? Boolean(approvedQuery.data || opportunitiesQuery.data)
    : isApproved
      ? Boolean(approvedQuery.data)
      : Boolean(opportunitiesQuery.data);

  return (
    <section aria-label={title} className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <VaultsFilterBar
          query={query}
          onSearchChange={handleSearchChange}
          assetOptions={assetOptions}
          assetFilter={assetFilter}
          onAssetChange={setAssetFilter}
          curatorOptions={curatorOptions}
          curatorFilter={curatorFilter}
          onCuratorChange={setCuratorFilter}
          riskFilter={riskFilter}
          onRiskChange={isApproved ? setRiskFilter : undefined}
          versionFilter={versionFilter}
          onVersionChange={setVersionFilter}
          chainOptions={chainOptions}
          chainFilter={chainFilter}
          onChainChange={setChainFilter}
          onClearFilters={() => {
            handleSearchChange("");
            setAssetFilter("");
            setCuratorFilter("");
            setRiskFilter("");
            setVersionFilter("");
            setChainFilter("");
          }}
        />

        <VaultsTable
          embedded
          vaults={paginatedVaults}
          isLoading={isLoading}
          isError={isError}
          onRetry={handleRetry}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
          interactive={true}
          caption="Morpho vaults across Tezos X, Base, and Ethereum"
          emptyMessage={
            versionFilter === "midnight"
              ? "No Midnight pools available."
              : query || assetFilter || curatorFilter || riskFilter || versionFilter || chainFilter !== ""
                ? "No vaults match your filters."
                : "No vaults available."
          }
        />
      </div>

      {hasData && totalPages > 1 && (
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
