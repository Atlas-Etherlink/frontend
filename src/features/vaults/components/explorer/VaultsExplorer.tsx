"use client";

import { useQuery } from "@tanstack/react-query";
import React from "react";
import { getCrossChainOpportunities, getVaultOpportunities } from "../../api/get-vaults";
import { useVaultFilters } from "../../hooks/useVaultFilters";
import type { VaultOpportunity } from "../../types";
import { VaultsFilterBar } from "./VaultsFilterBar";
import { VaultsPagination } from "./VaultsPagination";
import { VaultsTable } from "./VaultsTable";

type ExplorerSource = "approved" | "crossChain";

interface VaultsExplorerProps {
  title?: string;
  /** "approved": reviewed Tezos X vaults. "crossChain": read-only rows on other chains. */
  source?: ExplorerSource;
}

const SOURCES: Record<
  ExplorerSource,
  { queryKey: readonly string[]; fetch: () => Promise<{ items: VaultOpportunity[]; policy_notice: string }> }
> = {
  approved: { queryKey: ["atlas", "vaults", "v1"], fetch: getVaultOpportunities },
  crossChain: { queryKey: ["atlas", "opportunities", "v1"], fetch: getCrossChainOpportunities },
};

export function VaultsExplorer({ title = "Vaults", source = "approved" }: VaultsExplorerProps) {
  const config = SOURCES[source];
  const isCrossChain = source === "crossChain";
  const headingId = isCrossChain ? "cross-chain-heading" : "markets-heading";

  const vaultsQuery = useQuery({
    queryKey: config.queryKey,
    queryFn: config.fetch,
  });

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
    riskFilter,
    setRiskFilter,
    versionFilter,
    setVersionFilter,
    chainFilter,
    setChainFilter,
    chainOptions,
    assetOptions,
    sortedVaults,
    paginatedVaults,
    totalPages,
  } = useVaultFilters(vaultsQuery.data?.items ?? []);

  return (
    <section aria-labelledby={headingId} className="scroll-mt-20 space-y-3">
      <VaultsFilterBar
        title={title}
        headingId={headingId}
        query={query}
        onSearchChange={handleSearchChange}
        assetOptions={assetOptions}
        assetFilter={assetFilter}
        onAssetChange={setAssetFilter}
        riskFilter={riskFilter}
        onRiskChange={isCrossChain ? undefined : setRiskFilter}
        versionFilter={versionFilter}
        onVersionChange={setVersionFilter}
        chainOptions={isCrossChain ? chainOptions : []}
        chainFilter={chainFilter}
        onChainChange={isCrossChain ? setChainFilter : undefined}
        resultCount={vaultsQuery.data ? sortedVaults.length : undefined}
        onClearFilters={() => {
          handleSearchChange("");
          setAssetFilter("");
          setRiskFilter("");
          setVersionFilter("");
          setChainFilter("");
        }}
      />

      {vaultsQuery.isError && vaultsQuery.data && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          Could not refresh the catalog. Showing the last loaded data, which may be out of date.{" "}
          <button type="button" onClick={() => vaultsQuery.refetch()} className="font-semibold underline cursor-pointer">
            Retry
          </button>
        </p>
      )}

      {isCrossChain && (
        <p
          role="note"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
        >
          <strong>Curated Top 10 for Tezos X Users · Not depositable from Tezos X</strong> via direct native ERC-4626
          calls. Ranked by net yield after vault fees, instant withdrawable liquidity, low destination gas (Base &amp;
          Ethereum), and non-gated retail access. Click any pool to inspect full fee drag and deposit cross-chain.
        </p>
      )}

      <VaultsTable
        vaults={paginatedVaults}
        isLoading={vaultsQuery.isLoading}
        isError={vaultsQuery.isError && !vaultsQuery.data}
        onRetry={() => vaultsQuery.refetch()}
        sortKey={sortKey}
        sortDirection={sortDirection}
        onSort={handleSort}
        interactive={true}
        caption={isCrossChain ? "Cross-chain Morpho V2 and Midnight opportunities" : "Approved Tezos X vaults"}
        emptyMessage={
          versionFilter === "midnight"
            ? "No Morpho Midnight pools available in the current snapshot."
            : query || assetFilter || riskFilter || versionFilter || chainFilter !== ""
              ? "No vaults match the current search and filters."
              : isCrossChain
                ? "No cross-chain opportunities."
                : "No approved vaults yet."
        }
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
