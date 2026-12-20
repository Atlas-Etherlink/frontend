"use client";

import React from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { chainDisplayName } from "@/lib/chain-config/chains";
import type { PoolVersionFilter, RiskTier } from "../../types";

type RiskValue = RiskTier | "";

const VERSION_OPTIONS: ReadonlyArray<{ value: PoolVersionFilter; label: string }> = [
  { value: "", label: "All" },
  { value: "v1.1", label: "V1.1" },
  { value: "v2", label: "V2" },
  { value: "midnight", label: "Midnight" },
];

const dot = (className: string) => <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${className}`} />;

const RISK_OPTIONS: ReadonlyArray<SelectOption<RiskValue>> = [
  { value: "", label: "All risk tiers", icon: dot("bg-border") },
  { value: "standard", label: "Standard", icon: dot("bg-positive") },
  { value: "elevated", label: "Elevated", icon: dot("bg-warning") },
  { value: "high", label: "High", icon: dot("bg-danger") },
];

interface VaultsFilterBarProps {
  title?: string;
  headingId?: string;
  query: string;
  onSearchChange: (query: string) => void;
  assetOptions?: string[];
  assetFilter?: string;
  onAssetChange?: (asset: string) => void;
  riskFilter?: RiskTier | "";
  onRiskChange?: ((risk: RiskTier | "") => void) | undefined;
  versionFilter?: PoolVersionFilter;
  onVersionChange?: ((version: PoolVersionFilter) => void) | undefined;
  chainOptions?: number[];
  chainFilter?: number | "";
  onChainChange?: ((chainId: number | "") => void) | undefined;
  resultCount?: number | undefined;
  /** Shown with a reset control when any filter or search is active. */
  onClearFilters?: (() => void) | undefined;
}

export function VaultsFilterBar({
  title = "Vaults",
  headingId = "markets-heading",
  query,
  onSearchChange,
  assetOptions = [],
  assetFilter = "",
  onAssetChange,
  riskFilter = "",
  onRiskChange,
  versionFilter = "",
  onVersionChange,
  chainOptions = [],
  chainFilter = "",
  onChainChange,
  resultCount,
  onClearFilters,
}: VaultsFilterBarProps) {
  const assetSelectOptions: ReadonlyArray<SelectOption<string>> = [
    { value: "", label: "All assets", icon: dot("bg-border") },
    ...assetOptions.map((symbol) => ({ value: symbol, label: symbol, icon: <TokenIcon symbol={symbol} className="h-4 w-4" /> })),
  ];
  const chainSelectOptions: ReadonlyArray<SelectOption<string>> = [
    { value: "", label: "All chains", icon: dot("bg-border") },
    ...chainOptions.map((cid) => ({ value: String(cid), label: chainDisplayName(cid), icon: dot("bg-accent") })),
  ];
  const hasActiveFilter = Boolean(query.trim() || assetFilter || riskFilter || versionFilter || chainFilter !== "");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        <h2 id={headingId} className="text-lg font-semibold tracking-tight text-primary">
          {title}
        </h2>
        {resultCount !== undefined && (
          <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium tabular-nums text-secondary">
            {resultCount}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onClearFilters && hasActiveFilter && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-9 rounded-md px-2.5 text-xs font-medium text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            Clear filters
          </button>
        )}
        {onVersionChange && (
          <div
            role="group"
            aria-label="Filter by pool version"
            className="inline-flex items-center rounded-md border border-border bg-surface p-0.5"
          >
            {VERSION_OPTIONS.map((option) => {
              const active = versionFilter === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onVersionChange(option.value)}
                  className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
                    active ? "bg-accent text-white" : "text-secondary hover:bg-surface-muted hover:text-primary"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
        {onChainChange && chainOptions.length > 1 && (
          <Select
            label="Filter by chain"
            value={chainFilter === "" ? "" : String(chainFilter)}
            options={chainSelectOptions}
            onChange={(val) => onChainChange(val === "" ? "" : Number(val))}
            align="end"
          />
        )}
        {onAssetChange && assetOptions.length > 0 && (
          <Select label="Filter by asset" value={assetFilter} options={assetSelectOptions} onChange={onAssetChange} align="end" />
        )}
        {onRiskChange && (
          <Select label="Filter by risk tier" value={riskFilter} options={RISK_OPTIONS} onChange={onRiskChange} align="end" />
        )}
        <div className="relative w-full sm:w-72">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            value={query}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Search vaults"
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search vault, asset, curator…"
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-8 text-sm text-primary outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-secondary hover:bg-surface-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
              aria-label="Clear search"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
