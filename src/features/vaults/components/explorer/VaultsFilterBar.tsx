"use client";

import React from "react";
import type { RiskTier } from "../../types";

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
}

const selectClass =
  "h-10 rounded-full border border-border bg-surface-muted px-3 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer";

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
}: VaultsFilterBarProps) {
  return (
    <div className="flex items-center justify-between px-2 py-3">
      <h2 id={headingId} className="font-serif text-3xl tracking-tight text-primary">
        {title}
      </h2>

      <div className="relative flex items-center justify-end gap-2">
        {onAssetChange && assetOptions.length > 0 && (
          <select
            aria-label="Filter by asset"
            value={assetFilter}
            onChange={(event) => onAssetChange(event.target.value)}
            className={selectClass}
          >
            <option value="">All assets</option>
            {assetOptions.map((symbol) => (
              <option key={symbol} value={symbol}>
                {symbol}
              </option>
            ))}
          </select>
        )}
        {onRiskChange && (
          <select
            aria-label="Filter by risk tier"
            value={riskFilter}
            onChange={(event) => onRiskChange(event.target.value as RiskTier | "")}
            className={selectClass}
          >
            <option value="">All risk tiers</option>
            <option value="standard">Standard</option>
            <option value="elevated">Elevated</option>
            <option value="high">High</option>
          </select>
        )}
        {!isSearchOpen ? (
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-muted text-secondary transition-colors hover:border-accent hover:text-primary focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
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
              placeholder="Search vault, curator or asset"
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
