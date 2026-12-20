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

function ChainDotIcon({ chainId }: { chainId: number }) {
  const src =
    chainId === 42793
      ? "/tokens/etherlink.svg"
      : chainId === 8453
        ? "/tokens/base.svg"
        : "/tokens/eth.svg";
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className="h-4 w-4 shrink-0 rounded-[4px] object-contain"
    />
  );
}

const dot = (className: string) => <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${className}`} />;

const RISK_OPTIONS: ReadonlyArray<SelectOption<RiskValue>> = [
  { value: "", label: "All risks", icon: dot("bg-border") },
  { value: "standard", label: "Standard", icon: dot("bg-positive") },
  { value: "elevated", label: "Elevated", icon: dot("bg-warning") },
  { value: "high", label: "High", icon: dot("bg-danger") },
];

interface VaultsFilterBarProps {
  query: string;
  onSearchChange: (query: string) => void;
  assetOptions?: string[];
  assetFilter?: string;
  onAssetChange?: (asset: string) => void;
  curatorOptions?: string[];
  curatorFilter?: string;
  onCuratorChange?: ((curator: string) => void) | undefined;
  riskFilter?: RiskTier | "";
  onRiskChange?: ((risk: RiskTier | "") => void) | undefined;
  versionFilter?: PoolVersionFilter;
  onVersionChange?: ((version: PoolVersionFilter) => void) | undefined;
  chainOptions?: number[];
  chainFilter?: number | "";
  onChainChange?: ((chainId: number | "") => void) | undefined;
  onClearFilters?: (() => void) | undefined;
}

export function VaultsFilterBar({
  query,
  onSearchChange,
  assetOptions = [],
  assetFilter = "",
  onAssetChange,
  curatorOptions = [],
  curatorFilter = "",
  onCuratorChange,
  riskFilter = "",
  onRiskChange,
  versionFilter = "",
  onVersionChange,
  chainOptions = [],
  chainFilter = "",
  onChainChange,
  onClearFilters,
}: VaultsFilterBarProps) {
  const assetSelectOptions: ReadonlyArray<SelectOption<string>> = [
    { value: "", label: "Asset", icon: dot("bg-border") },
    ...assetOptions.map((symbol) => ({
      value: symbol,
      label: symbol,
      icon: <TokenIcon symbol={symbol} className="h-4 w-4" />,
    })),
  ];

  const chainSelectOptions: ReadonlyArray<SelectOption<string>> = [
    { value: "", label: "Network", icon: dot("bg-border") },
    ...chainOptions.map((cid) => ({
      value: String(cid),
      label: cid === 42793 ? "Tezos X" : chainDisplayName(cid),
      icon: <ChainDotIcon chainId={cid} />,
    })),
  ];

  const curatorSelectOptions: ReadonlyArray<SelectOption<string>> = [
    { value: "", label: "Curator", icon: dot("bg-border") },
    ...curatorOptions.map((name) => ({
      value: name,
      label: name,
    })),
  ];

  const hasActiveFilter = Boolean(
    query.trim() || assetFilter || curatorFilter || riskFilter || versionFilter || chainFilter !== "",
  );

  return (
    <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        {onChainChange && chainOptions.length > 0 && (
          <Select
            label="Filter by network"
            value={chainFilter === "" ? "" : String(chainFilter)}
            options={chainSelectOptions}
            onChange={(val) => onChainChange(val === "" ? "" : Number(val))}
            align="start"
          />
        )}
        {onAssetChange && assetOptions.length > 0 && (
          <Select
            label="Filter by asset"
            value={assetFilter}
            options={assetSelectOptions}
            onChange={onAssetChange}
            align="start"
          />
        )}
        {onCuratorChange && curatorOptions.length > 0 && (
          <Select
            label="Filter by curator"
            value={curatorFilter}
            options={curatorSelectOptions}
            onChange={onCuratorChange}
            align="start"
          />
        )}
        {onRiskChange && (
          <Select
            label="Filter by risk tier"
            value={riskFilter}
            options={RISK_OPTIONS}
            onChange={onRiskChange}
            align="start"
          />
        )}
        {onVersionChange && (
          <div
            role="group"
            aria-label="Filter by pool version"
            className="inline-flex items-center rounded-md border border-border bg-surface-muted/60 p-0.5"
          >
            {VERSION_OPTIONS.map((option) => {
              const active = versionFilter === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onVersionChange(option.value)}
                  className={`h-7 rounded px-2.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
                    active ? "bg-surface text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "text-secondary hover:text-primary"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
        {onClearFilters && hasActiveFilter && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-8 rounded-md px-2 text-xs font-medium text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <div className="relative w-full sm:w-64">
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
          aria-label="Filter vaults"
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="Filter vaults"
          className="h-9 w-full rounded-md border border-transparent bg-surface-muted/80 pl-9 pr-8 text-sm text-primary placeholder:text-secondary outline-none transition-colors duration-150 focus:border-border focus:bg-surface focus:ring-2 focus:ring-accent/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-secondary hover:bg-surface hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            aria-label="Clear search"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
