"use client";

import React from "react";
import type { SortDirection, SortKey, VaultOpportunity } from "../../types";
import { VaultRow } from "./VaultRow";

interface VaultsTableProps {
  vaults: VaultOpportunity[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSort: (key: SortKey) => void;
  /** Rows link to a detail page only for approved Tezos X vaults. */
  interactive?: boolean;
  emptyMessage?: string;
  caption?: string;
}

export function VaultsTable({
  vaults,
  isLoading,
  isError,
  onRetry,
  sortKey,
  sortDirection,
  onSort,
  interactive = true,
  emptyMessage = "No vaults match the search query.",
  caption,
}: VaultsTableProps) {
  const renderSortIndicator = (key: SortKey) => {
    const isSorted = sortKey === key;
    return (
      <span
        className={`ml-1 inline-block transition-opacity ${
          isSorted
            ? "opacity-100 font-bold text-primary"
            : "opacity-0 group-hover/th:opacity-100 text-secondary"
        }`}
      >
        {isSorted ? (sortDirection === "asc" ? "↑" : "↓") : "↑"}
      </span>
    );
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-border-subtle">
      <table className="w-full min-w-[960px] border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-surface-muted text-xs font-semibold text-secondary">
          <tr>
            {/* Vault */}
            <th
              scope="col"
              className="group/th px-5 py-4 cursor-pointer select-none hover:text-primary transition-colors"
              onClick={() => onSort("vault")}
            >
              <div className="flex items-center gap-1">
                <span>Vault</span>
                {renderSortIndicator("vault")}
              </div>
            </th>

            {/* Deposits (TVL) */}
            <th
              scope="col"
              className="group/th px-5 py-4 cursor-pointer select-none hover:text-primary transition-colors"
              onClick={() => onSort("deposits")}
            >
              <div className="flex items-center gap-1">
                <span>Deposits</span>
                {renderSortIndicator("deposits")}
              </div>
            </th>

            {/* Liquidity */}
            <th
              scope="col"
              className="group/th px-5 py-4 cursor-pointer select-none hover:text-primary transition-colors"
              onClick={() => onSort("liquidity")}
            >
              <div className="flex items-center gap-1">
                <span>Liquidity</span>
                {renderSortIndicator("liquidity")}
              </div>
            </th>

            {/* Exposure */}
            <th scope="col" className="px-5 py-4 select-none">
              <span>Exposure</span>
            </th>

            {/* Curator */}
            <th
              scope="col"
              className="group/th px-5 py-4 cursor-pointer select-none hover:text-primary transition-colors"
              onClick={() => onSort("curator")}
            >
              <div className="flex items-center gap-1">
                <span>Curator</span>
                {renderSortIndicator("curator")}
              </div>
            </th>

            {/* Risk */}
            <th scope="col" className="px-5 py-4 select-none">
              <span>Risk</span>
            </th>

            {/* APY */}
            <th
              scope="col"
              className="group/th px-5 py-4 text-right cursor-pointer select-none hover:text-primary transition-colors"
              onClick={() => onSort("apy")}
            >
              <div className="flex items-center justify-end gap-1">
                <span>APY</span>
                {renderSortIndicator("apy")}
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <tr>
              <td colSpan={7} className="px-5 py-12 text-center text-secondary">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
                <p>Loading vault opportunities…</p>
              </td>
            </tr>
          )}
          {isError && (
            <tr>
              <td colSpan={7} className="px-5 py-12 text-center">
                <p className="font-medium text-primary">
                  Vault opportunities are unavailable
                </p>
                <p className="mt-1 text-secondary text-xs">
                  Please retry when the read-only data service is available.
                </p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-4 rounded-full bg-primary px-4 py-2 font-semibold text-white focus:outline-hidden focus:ring-2 focus:ring-accent cursor-pointer"
                >
                  Retry
                </button>
              </td>
            </tr>
          )}
          {!isLoading && !isError && vaults.length === 0 && (
            <tr>
              <td colSpan={7} className="px-5 py-12 text-center text-secondary">
                {emptyMessage}
              </td>
            </tr>
          )}
          {!isLoading &&
            !isError &&
            vaults.map((vault) => (
              <VaultRow
                key={`${vault.chain_id}:${vault.vault_address}:${vault.version}`}
                vault={vault}
                interactive={interactive}
              />
            ))}
        </tbody>
      </table>
    </div>
  );
}
