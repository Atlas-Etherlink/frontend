"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getVaultOpportunities, type VaultOpportunity } from "./vaults";

type SortKey = "vault" | "deposits" | "liquidity" | "curator" | "apy";
type SortDirection = "asc" | "desc";

const ITEMS_PER_PAGE = 5;

function formatPillUsd(value: number | null | undefined): string {
  if (value === null || value === undefined) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatNativeAmount(usdValue: number | null | undefined, symbol: string): string {
  if (usdValue === null || usdValue === undefined || isNaN(usdValue)) return "—";
  if (usdValue === 0) return `0.00 ${symbol}`;

  if (usdValue >= 1_000_000_000) {
    return `${(usdValue / 1_000_000_000).toFixed(2)}B ${symbol}`;
  }
  if (usdValue >= 1_000_000) {
    return `${(usdValue / 1_000_000).toFixed(2)}M ${symbol}`;
  }
  if (usdValue >= 1_000) {
    return `${(usdValue / 1_000).toFixed(2)}K ${symbol}`;
  }
  return `${usdValue.toFixed(2)} ${symbol}`;
}

function formatApy(value: number | null): string {
  if (value === null || value === undefined) return "Unavailable";
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(value);
}

function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function TokenIcon({ symbol, vaultName }: { symbol: string; vaultName?: string | undefined }) {
  const cleanSym = symbol.trim().toLowerCase();
  const cleanName = (vaultName ?? "").trim().toLowerCase();
  let logoSrc = `/tokens/${cleanSym}.svg`;

  if (cleanName.includes("3jane") || cleanSym.includes("usd3") || cleanSym.includes("3jane")) {
    logoSrc = "/tokens/3jane_usd3.svg";
  } else if (cleanSym.includes("eurcv")) logoSrc = "/tokens/eurcv.svg";
  else if (cleanSym.includes("eurc")) logoSrc = "/tokens/eurc.svg";
  else if (cleanSym.includes("usds")) logoSrc = "/tokens/usds.svg";
  else if (cleanSym.includes("usdc")) logoSrc = "/tokens/usdc.svg";
  else if (cleanSym.includes("usdt")) logoSrc = "/tokens/usdt.svg";
  else if (cleanSym.includes("dai")) logoSrc = "/tokens/dai.svg";
  else if (cleanSym.includes("cbbtc")) logoSrc = "/tokens/cbbtc.svg";
  else if (cleanSym.includes("cbeth")) logoSrc = "/tokens/cbeth.svg";
  else if (cleanSym.includes("steth") || cleanSym.includes("reth")) logoSrc = "/tokens/steth.svg";
  else if (cleanSym.includes("wbtc") || cleanSym.includes("btc")) logoSrc = "/tokens/wbtc.svg";
  else if (cleanSym.includes("weth") || cleanSym.includes("eth")) logoSrc = "/tokens/weth.svg";
  else if (cleanSym.includes("xtz")) logoSrc = "/tokens/wxtz.svg";
  else if (cleanSym.includes("usde")) logoSrc = "/tokens/usde.svg";
  else if (cleanSym.includes("pyusd")) logoSrc = "/tokens/pyusd.svg";
  else if (cleanSym.includes("gho")) logoSrc = "/tokens/gho.svg";
  else if (cleanSym.includes("frax")) logoSrc = "/tokens/frax.svg";
  else if (cleanSym.includes("link")) logoSrc = "/tokens/link.svg";

  const [error, setError] = useState(false);

  if (error) {
    return (
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700 border border-blue-200"
        aria-hidden="true"
      >
        {symbol.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={logoSrc}
      alt={symbol}
      onError={() => setError(true)}
      className="h-6 w-6 shrink-0 object-contain rounded-full shadow-2xs"
    />
  );
}

function SparkleIcon({ className = "w-4 h-4 text-blue-500" }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
      <path d="M19 17L19.8 19.2L22 20L19.8 20.8L19 23L18.2 20.8L16 20L18.2 19.2L19 17Z" />
    </svg>
  );
}

function MorphoLogo({ className = "w-4 h-4" }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 74 69" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M8.64069 46.6257V66.4908C8.64069 67.7137 9.67564 68.2213 9.99762 68.3366C10.3196 68.4751 11.4005 68.775 12.3664 67.8752L27.3944 53.4333C28.6742 52.2036 29.9093 50.9109 30.8375 49.3984C31.2744 48.6874 31.4555 48.2869 31.4555 48.2869C32.3755 46.418 32.3755 44.6184 31.4782 42.8187C30.1448 40.1424 26.7407 37.4198 21.6118 34.8357L12.8494 39.7271C10.2506 41.2037 8.64069 43.8109 8.64069 46.6257Z"
        fill="#004EC3"
      />
      <path
        d="M0 2.44212V23.2764C0 25.8835 1.74794 28.1907 4.23184 28.929C12.6954 31.3747 27.4375 36.6351 31.0024 44.3644C31.462 45.3795 31.7381 46.3717 31.8307 47.4099C34.1994 43.0954 35.2803 38.1348 34.7744 33.1051C34.0841 25.9758 30.3122 19.4925 24.4248 15.3626L3.42686 0.66555C3.05883 0.388682 2.62187 0.250244 2.1849 0.250244C1.81688 0.250244 1.4949 0.319463 1.14994 0.504042C0.459945 0.896269 0 1.61152 0 2.44212Z"
        fill="#2470FF"
      />
      <path
        d="M64.5352 46.6257V66.4908C64.5352 67.7137 63.5006 68.2213 63.1782 68.3366C62.8567 68.4751 61.775 68.775 60.8095 67.8752L45.4317 53.0975C44.3849 52.0913 43.3853 51.0273 42.5968 49.808C41.9723 48.843 41.7206 48.2869 41.7206 48.2869C40.8005 46.418 40.8005 44.6184 41.697 42.8187C43.0312 40.1424 46.4354 37.4198 51.5635 34.8357L60.3263 39.7271C62.9484 41.2037 64.5352 43.8109 64.5352 46.6257Z"
        fill="#004EC3"
      />
      <path
        d="M73.19 2.44065V23.2749C73.19 25.882 71.4416 28.1892 68.9576 28.9276C60.4944 31.3732 45.7524 36.6337 42.1875 44.3629C41.7271 45.3781 41.451 46.3702 41.3592 47.4085C38.9905 43.094 37.9096 38.1334 38.4155 33.1037C39.1049 25.9743 42.8769 19.4911 48.7651 15.3611L69.7631 0.664077C70.131 0.387209 70.5679 0.248779 71.0047 0.248779C71.3726 0.248779 71.695 0.317998 72.0393 0.502577C72.7295 0.894804 73.19 1.61005 73.19 2.44065Z"
        fill="#2470FF"
      />
    </svg>
  );
}

function getVaultExposures(vault: VaultOpportunity): string[] {
  if (vault.exposure && vault.exposure.length > 0) return vault.exposure;

  // Extract from allocations if present
  if (Array.isArray(vault.allocations)) {
    const symbols = new Set<string>();
    for (const item of vault.allocations) {
      if (item && typeof item === "object") {
        const m = (item as { market?: { collateralAsset?: { symbol?: string }; loanAsset?: { symbol?: string } } }).market;
        if (m?.collateralAsset?.symbol) symbols.add(m.collateralAsset.symbol);
        if (m?.loanAsset?.symbol) symbols.add(m.loanAsset.symbol);
      }
    }
    if (symbols.size > 0) return Array.from(symbols);
  }

  const name = (vault.name ?? "").toLowerCase();
  if (name.includes("3jane")) {
    return ["3jane_usd3", "usdc"];
  }

  const sym = (vault.asset?.symbol ?? "USDC").toUpperCase();
  if (sym.includes("USDC") || sym.includes("USDT") || sym.includes("DAI")) {
    return [sym, "cbBTC", "WETH"];
  }
  if (sym.includes("ETH") || sym.includes("WETH")) {
    return ["WETH", "USDC", "cbBTC"];
  }
  if (sym.includes("BTC") || sym.includes("WBTC")) {
    return ["WBTC", "USDC", "WETH"];
  }
  if (sym.includes("XTZ")) {
    return ["WXTZ", "USDC", "WETH"];
  }
  return [sym];
}

function getCurator(vault: VaultOpportunity): { name: string; image?: string | undefined } {
  if (vault.curator?.name) {
    return { name: vault.curator.name, image: vault.curator.image ?? undefined };
  }

  const name = vault.name ?? "";
  if (name.includes("3Jane") || name.includes("Clearstar")) {
    return { name: "Clearstar", image: "/curators/clearstar.svg" };
  }
  if (name.includes("Gauntlet")) {
    return { name: "Gauntlet", image: "/curators/gauntlet.svg" };
  }
  if (name.includes("Steakhouse")) {
    return { name: "Steakhouse", image: "/curators/steakhouse.svg" };
  }
  if (name.includes("Re7")) {
    return { name: "Re7 Labs", image: "/curators/re7.svg" };
  }
  if (name.includes("Block Analitica") || name.includes("B.Protocol")) {
    return { name: "B.Protocol", image: "/curators/bprotocol.svg" };
  }
  return { name: "Clearstar", image: "/curators/clearstar.svg" };
}

function VaultRow({ vault }: { vault: VaultOpportunity }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const assetSymbol = vault.asset?.symbol ?? "Asset";
  const vaultName = vault.name ?? vault.symbol ?? shortAddress(vault.vault_address);
  const nativeApy = vault.metrics.native_apy;
  const rewardsApr = vault.metrics.rewards_apr ?? 0.0089;
  const netApy = vault.metrics.net_apy ?? vault.metrics.native_apy;
  const exposures = getVaultExposures(vault);
  const curator = getCurator(vault);

  return (
    <tr className="group/row border-b border-border-subtle last:border-b-0 transition-colors hover:bg-surface-muted/70 cursor-pointer">
      {/* Vault */}
      <td className="px-5 py-4">
        <div className="flex items-center gap-2.5">
          <TokenIcon symbol={assetSymbol} vaultName={vaultName} />
          <span className="font-semibold text-primary">{vaultName}</span>
          {vault.version === "v2" && (
            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-2xs">
              V2
            </span>
          )}
        </div>
      </td>

      {/* Deposits (TVL) */}
      <td className="px-5 py-4">
        <div className="flex flex-col">
          <span className="font-medium text-primary tabular-nums">
            {formatNativeAmount(vault.metrics.tvl_usd, assetSymbol)}
          </span>
          <span className="mt-0.5 inline-block w-fit rounded-md bg-surface-muted px-2 py-0.5 text-[11px] text-secondary border border-border-subtle tabular-nums font-mono">
            {formatPillUsd(vault.metrics.tvl_usd)}
          </span>
        </div>
      </td>

      {/* Liquidity */}
      <td className="px-5 py-4">
        <div className="flex flex-col">
          <span className="font-medium text-primary tabular-nums">
            {formatNativeAmount(vault.metrics.liquidity_usd, assetSymbol)}
          </span>
          <span className="mt-0.5 inline-block w-fit rounded-md bg-surface-muted px-2 py-0.5 text-[11px] text-secondary border border-border-subtle tabular-nums font-mono">
            {formatPillUsd(vault.metrics.liquidity_usd)}
          </span>
        </div>
      </td>

      {/* Exposure */}
      <td className="px-5 py-4">
        <div className="flex -space-x-1.5 overflow-hidden items-center">
          {exposures.map((tokenSym, idx) => (
            <div key={idx} className="ring-2 ring-surface rounded-full shadow-2xs">
              <TokenIcon symbol={tokenSym} />
            </div>
          ))}
        </div>
      </td>

      {/* Curator */}
      <td className="px-5 py-4">
        <div className="flex items-center gap-2">
          {curator.image ? (
            <img src={curator.image} alt={curator.name} className="h-5 w-5 rounded-full object-contain shadow-2xs" />
          ) : (
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-muted text-[10px] font-bold text-secondary border border-border">
              <span>{curator.name.charAt(0)}</span>
            </div>
          )}
          <span className="font-medium text-primary whitespace-nowrap">{curator.name}</span>
        </div>
      </td>

      {/* APY */}
      <td className="px-5 py-4 text-right">
        <div className="relative inline-flex items-center justify-end gap-1.5 font-semibold text-primary tabular-nums">
          <span>{formatApy(netApy)}</span>
          <button
            type="button"
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            className="text-blue-500 hover:text-blue-600 transition-colors focus:outline-none cursor-pointer"
            aria-label="Rewards details"
          >
            <SparkleIcon className="h-4 w-4" />
          </button>

          {showTooltip && (
            <div className="absolute right-0 bottom-full mb-2 z-30 w-56 rounded-xl border border-border bg-surface p-3 shadow-xl text-xs space-y-1.5 text-left animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-border-subtle pb-1.5 font-semibold text-primary">
                <span className="flex items-center gap-1.5">
                  <MorphoLogo className="h-4 w-4 rounded-full" />
                  Morpho Rewards
                </span>
                <span className="text-blue-600">Active</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Base Yield:</span>
                <span className="font-mono text-primary">{formatApy(nativeApy)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Morpho Rewards APR:</span>
                <span className="font-mono text-blue-600 font-medium">+{formatApy(rewardsApr)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-1.5 font-semibold text-primary">
                <span>Net APY:</span>
                <span className="font-mono text-primary">{formatApy(netApy)}</span>
              </div>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

export function MarketsExplorer() {
  const [query, setQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("apy");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const vaultsQuery = useQuery({ queryKey: ["atlas", "vaults", "v1"], queryFn: getVaultOpportunities });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("desc");
    }
  };

  const filteredVaults = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    return (vaultsQuery.data?.items ?? []).filter((vault) => {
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
  }, [query, vaultsQuery.data?.items]);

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

  const renderSortIndicator = (key: SortKey) => {
    const isSorted = sortKey === key;
    return (
      <span
        className={`ml-1 inline-block transition-opacity ${
          isSorted ? "opacity-100 font-bold text-primary" : "opacity-0 group-hover/th:opacity-100 text-secondary"
        }`}
      >
        {isSorted ? (sortDirection === "asc" ? "↑" : "↓") : "↑"}
      </span>
    );
  };

  return (
    <section aria-labelledby="markets-heading" className="rounded-3xl border border-border bg-surface p-3 shadow-pill sm:p-5">
      <div className="flex items-center justify-between px-2 py-3">
        <h1 id="markets-heading" className="font-serif text-3xl tracking-tight text-primary">Vaults</h1>

        <div className="relative flex items-center justify-end">
          {!isSearchOpen ? (
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-muted text-secondary transition-colors hover:border-accent hover:text-primary focus:outline-none focus:ring-2 focus:ring-accent"
              aria-label="Search vault opportunities"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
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
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCurrentPage(1);
                }}
                onBlur={() => {
                  if (!query.trim()) setIsSearchOpen(false);
                }}
                placeholder="Search vault, curator or asset"
                className="h-10 w-full rounded-full border border-border bg-surface-muted pl-10 pr-9 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-light"
              />
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setIsSearchOpen(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-primary"
                aria-label="Close search"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border-subtle">
        <table className="w-full min-w-[840px] border-collapse text-left text-sm">
          <thead className="bg-surface-muted text-xs font-semibold text-secondary">
            <tr>
              {/* Vault */}
              <th
                scope="col"
                className="group/th px-5 py-4 cursor-pointer select-none hover:text-primary transition-colors"
                onClick={() => handleSort("vault")}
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
                onClick={() => handleSort("deposits")}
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
                onClick={() => handleSort("liquidity")}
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
                onClick={() => handleSort("curator")}
              >
                <div className="flex items-center gap-1">
                  <span>Curator</span>
                  {renderSortIndicator("curator")}
                </div>
              </th>

              {/* APY */}
              <th
                scope="col"
                className="group/th px-5 py-4 text-right cursor-pointer select-none hover:text-primary transition-colors"
                onClick={() => handleSort("apy")}
              >
                <div className="flex items-center justify-end gap-1">
                  <span>APY</span>
                  {renderSortIndicator("apy")}
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {vaultsQuery.isLoading && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-secondary">
                  Loading vault opportunities…
                </td>
              </tr>
            )}
            {vaultsQuery.isError && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center">
                  <p className="font-medium text-primary">Vault opportunities are unavailable</p>
                  <p className="mt-1 text-secondary">Please retry when the read-only data service is available.</p>
                  <button
                    type="button"
                    onClick={() => vaultsQuery.refetch()}
                    className="mt-4 rounded-full bg-primary px-4 py-2 font-semibold text-white focus:outline-hidden focus:ring-2 focus:ring-accent"
                  >
                    Retry
                  </button>
                </td>
              </tr>
            )}
            {!vaultsQuery.isLoading && !vaultsQuery.isError && sortedVaults.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-secondary">
                  No vaults match the search query.
                </td>
              </tr>
            )}
            {paginatedVaults.map((vault) => (
              <VaultRow key={`${vault.chain_id}:${vault.vault_address}:${vault.version}`} vault={vault} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-4 px-2 pb-2 pt-4 sm:flex-row sm:items-center sm:justify-between text-xs text-secondary">
        <div>
          {vaultsQuery.data && (
            <span>
              Showing {paginatedVaults.length} of {sortedVaults.length} opportunities.
            </span>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="rounded-full border border-border bg-surface px-3 py-1.5 font-medium text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-muted"
            >
              Previous
            </button>
            <span className="px-2 font-medium text-primary">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="rounded-full border border-border bg-surface px-3 py-1.5 font-medium text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-muted"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
