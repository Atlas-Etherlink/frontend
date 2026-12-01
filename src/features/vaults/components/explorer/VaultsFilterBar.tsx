"use client";

import React from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { TokenIcon } from "@/components/ui/TokenIcon";
import type { RiskTier } from "../../types";

type RiskValue = RiskTier | "";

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
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  onSearchChange: (query: string) => void;
  assetOptions?: string[];
  assetFilter?: string;
  onAssetChange?: (asset: string) => void;
  riskFilter?: RiskTier | "";
  onRiskChange?: ((risk: RiskTier | "") => void) | undefined;
  /** Shown with a reset control when any filter or search is active. */
  onClearFilters?: (() => void) | undefined;
}

export function VaultsFilterBar({
  title = "Vaults",
  headingId = "markets-heading",
  query,
  isSearchOpen,
  setIsSearchOpen,
  onSearchChange,
  assetOptions = [],
  assetFilter = "",
  onAssetChange,
  riskFilter = "",
  onRiskChange,
  onClearFilters,
}: VaultsFilterBarProps) {
  const assetSelectOptions: ReadonlyArray<SelectOption<string>> = [
    { value: "", label: "All assets", icon: dot("bg-border") },
    ...assetOptions.map((symbol) => ({ value: symbol, label: symbol, icon: <TokenIcon symbol={symbol} className="h-4 w-4" /> })),
  ];
  const hasActiveFilter = Boolean(query.trim() || assetFilter || riskFilter);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-2 py-3">
      <h2 id={headingId} className="font-serif text-3xl tracking-tight text-primary text-balance">
        {title}
      </h2>

      <div className="relative flex flex-wrap items-center justify-end gap-2">
        {onClearFilters && hasActiveFilter && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-10 rounded-full px-3 text-sm font-medium text-secondary transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            Clear filters
          </button>
        )}
        {onAssetChange && assetOptions.length > 0 && (
          <Select label="Filter by asset" value={assetFilter} options={assetSelectOptions} onChange={onAssetChange} align="end" />
        )}
        {onRiskChange && (
          <Select label="Filter by risk tier" value={riskFilter} options={RISK_OPTIONS} onChange={onRiskChange} align="end" />
        )}
        {!isSearchOpen ? (
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-muted text-secondary transition-colors hover:border-accent hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            aria-label="Search vault opportunities"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </button>
        ) : (
          <div className="relative flex items-center w-64 sm:w-72 animate-in fade-in slide-in-from-right-4 duration-200">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-secondary"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              autoFocus
              value={query}
              onChange={(event) => onSearchChange(event.target.value)}
              onBlur={() => {
                if (!query.trim()) setIsSearchOpen(false);
              }}
              aria-label="Search vaults"
              type="search"
              autoComplete="off"
              spellCheck={false}
              placeholder="Search vault, curator, or asset…"
              className="h-10 w-full rounded-full border border-border bg-surface-muted pl-10 pr-9 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-light text-primary"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                setIsSearchOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-primary cursor-pointer"
              aria-label="Close search"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
