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
  interactive?: boolean;
  emptyMessage?: string;
  caption?: string;
  /** When embedded inside a unified rounded card, omit the outer border/radius. */
  embedded?: boolean;
}

const COLUMN_COUNT = 7;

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
  embedded = false,
}: VaultsTableProps) {
  const sortableTh = (key: SortKey, label: string, align: "left" | "right" = "left") => {
    const isSorted = sortKey === key;
    return (
      <th
        scope="col"
        aria-sort={isSorted ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}
        className={`px-4 py-3 ${align === "right" ? "text-right" : ""}`}
      >
        <button
          type="button"
          onClick={() => onSort(key)}
          className={`group/th inline-flex items-center gap-1 rounded font-medium transition-colors duration-150 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
            align === "right" ? "justify-end" : ""
          }`}
        >
          <span>{label}</span>
          <span
            aria-hidden="true"
            className={`transition-opacity duration-150 ${
              isSorted
                ? "opacity-100 font-bold text-primary"
                : "opacity-0 group-hover/th:opacity-100 group-focus-visible/th:opacity-100 text-secondary"
            }`}
          >
            {isSorted && sortDirection === "desc" ? "↓" : "↑"}
          </span>
        </button>
      </th>
    );
  };

  const wrapperClass = embedded
    ? "overflow-x-auto"
    : "overflow-x-auto rounded-xl border border-border bg-surface";

  return (
    <div className={wrapperClass}>
      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="border-b border-border-subtle text-xs font-medium text-secondary">
          <tr>
            <th scope="col" className="w-16 px-4 py-3 text-center font-medium">
              Network
            </th>
            {sortableTh("vault", "Vault")}
            {sortableTh("deposits", "Deposits")}
            {sortableTh("liquidity", "Liquidity")}
            <th scope="col" className="px-4 py-3 font-medium">
              Exposure
            </th>
            {sortableTh("curator", "Curator")}
            {sortableTh("apy", "APY", "right")}
          </tr>
        </thead>
        <tbody aria-live="polite" aria-busy={isLoading}>
          {isLoading && (
            <tr>
              <td colSpan={COLUMN_COUNT} className="px-4 py-12 text-center text-secondary">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
                <p>Loading vaults…</p>
              </td>
            </tr>
          )}
          {isError && (
            <tr>
              <td colSpan={COLUMN_COUNT} className="px-4 py-12 text-center">
                <p className="font-medium text-primary">Vaults are unavailable</p>
                <p className="mt-1 text-secondary text-xs">
                  Please retry when the data service is available.
                </p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-3 rounded-md bg-brand-black px-3.5 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
                >
                  Retry
                </button>
              </td>
            </tr>
          )}
          {!isLoading && !isError && vaults.length === 0 && (
            <tr>
              <td colSpan={COLUMN_COUNT} className="px-4 py-12 text-center text-secondary">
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
