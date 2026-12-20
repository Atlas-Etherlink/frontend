"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { formatApy, formatNativeAmount, formatUsdOrUnavailable, shortAddress } from "@/lib/utils/formatters";
import type { VaultOpportunity } from "../../types";
import { formatUpdatedAgo, getCurator, getFreshness, getVaultExposures } from "../../utils/vault-helpers";
import { PoolVersionBadge } from "../PoolVersionBadge";
import { RiskTierBadge } from "../RiskTierBadge";

function SparkleIcon({ className = "w-4 h-4 text-blue-500" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
      <path d="M19 17L19.8 19.2L22 20L19.8 20.8L19 23L18.2 20.8L16 20L18.2 19.2L19 17Z" />
    </svg>
  );
}

function MorphoLogo({ className = "w-4 h-4" }: { className?: string }) {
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

export function VaultRow({
  vault,
  interactive = true,
}: {
  vault: VaultOpportunity;
  /** Read-only rows (e.g. other chains) have no detail page and are not clickable. */
  interactive?: boolean;
}) {
  const router = useRouter();
  const [showTooltip, setShowTooltip] = useState(false);
  const assetSymbol = vault.asset?.symbol ?? "Asset";
  const vaultName = vault.name ?? vault.symbol ?? shortAddress(vault.vault_address);
  const nativeApy = vault.metrics.native_apy;
  const rewardsApr = vault.metrics.rewards_apr ?? null;
  const netApy = vault.metrics.net_apy ?? vault.metrics.native_apy;
  const hasRewards = (rewardsApr ?? 0) > 0.0001;
  const exposures = getVaultExposures(vault);
  const curator = getCurator(vault);
  const freshness = getFreshness(vault.fetched_at);
  const updatedAgo = formatUpdatedAgo(vault.fetched_at);
  const detailHref = `/vaults/${vault.chain_id}/${vault.vault_address}`;
  const depositsLabel =
    vault.metrics.tvl_usd != null
      ? formatUsdOrUnavailable(vault.metrics.tvl_usd)
      : vault.metrics.total_assets_tokens != null
        ? formatNativeAmount(vault.metrics.total_assets_tokens, assetSymbol)
        : "Unavailable";
  const liquidityLabel =
    vault.metrics.liquidity_usd != null
      ? formatUsdOrUnavailable(vault.metrics.liquidity_usd)
      : vault.metrics.liquidity_tokens != null
        ? formatNativeAmount(vault.metrics.liquidity_tokens, assetSymbol)
        : "Unavailable";

  const tvlBase = vault.metrics.tvl_usd ?? vault.metrics.total_assets_tokens ?? null;
  const liqBase = vault.metrics.liquidity_usd ?? vault.metrics.liquidity_tokens ?? null;
  const liqRatioPct =
    tvlBase != null && tvlBase > 0 && liqBase != null ? Math.min(100, Math.round((liqBase / tvlBase) * 100)) : null;

  const perfFee = vault.metrics.performance_fee;
  const mgmtFee = vault.metrics.management_fee;
  const feeSummary =
    perfFee != null || mgmtFee != null
      ? (perfFee ?? 0) === 0 && (mgmtFee ?? 0) === 0
        ? "0% vault fee"
        : [
            perfFee != null ? `${(perfFee * 100).toFixed(0)}% perf` : null,
            mgmtFee != null && mgmtFee > 0 ? `${(mgmtFee * 100).toFixed(2)}% mgmt` : null,
          ]
            .filter(Boolean)
            .join(" · ")
      : null;

  return (
    <tr
      onClick={interactive ? () => router.push(detailHref) : undefined}
      className={`group/row border-b border-border-subtle last:border-b-0 transition-colors duration-150 ${
        interactive ? "hover:bg-surface-muted/60 cursor-pointer" : ""
      }`}
    >
      {/* Vault */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          {vault.metrics.quality_rank != null && (
            <span
              title={`Ranked #${vault.metrics.quality_rank} for Tezos X Earn quality (net yield, liquidity, and low fee/gas drag)`}
              className="inline-flex h-5 min-w-6 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted px-1.5 text-[11px] font-semibold tabular-nums text-secondary"
            >
              #{vault.metrics.quality_rank}
            </span>
          )}
          <TokenIcon symbol={assetSymbol} vaultName={vaultName} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {interactive ? (
                <Link
                  href={detailHref}
                  onClick={(event) => event.stopPropagation()}
                  className="rounded-md font-semibold text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {vaultName}
                </Link>
              ) : (
                <span className="font-semibold text-primary">{vaultName}</span>
              )}
              <PoolVersionBadge version={vault.version} />
              {vault.version === "v2" && vault.metrics.has_midnight_adapter && (
                <span
                  title="Vault V2 allocating to fixed-rate Morpho Midnight via MidnightAdapter"
                  className="inline-flex shrink-0 items-center rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-indigo-700"
                >
                  Midnight Adapter
                </span>
              )}
              {vault.chain_id !== 42793 && (
                <span className="inline-flex shrink-0 items-center rounded-md border border-border-subtle bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-secondary">
                  {vault.chain_id === 8453 ? "Base" : vault.chain_id === 1 ? "Ethereum" : `Chain ${vault.chain_id}`}
                </span>
              )}
            </div>
            {feeSummary && <p className="mt-0.5 text-xs text-secondary tabular-nums">{feeSummary}</p>}
          </div>
        </div>
      </td>

      {/* Deposits (TVL) */}
      <td className="px-4 py-3.5">
        <span className="font-medium text-primary tabular-nums">{depositsLabel}</span>
      </td>

      {/* Liquidity */}
      <td className="px-4 py-3.5">
        <div className="font-medium text-primary tabular-nums">{liquidityLabel}</div>
        {liqRatioPct !== null && (
          <div className="mt-0.5 text-xs text-secondary tabular-nums">{liqRatioPct}% withdrawable</div>
        )}
      </td>

      {/* Exposure */}
      <td className="px-4 py-3.5">
        {exposures.length > 0 ? (
          <div className="flex -space-x-1.5 overflow-hidden items-center">
            {exposures.map((tokenSym) => (
              <div key={tokenSym} className="ring-2 ring-surface rounded-full" title={tokenSym}>
                <TokenIcon symbol={tokenSym} />
              </div>
            ))}
          </div>
        ) : (
          <span className="text-secondary">Unavailable</span>
        )}
      </td>

      {/* Curator */}
      <td className="px-4 py-3.5">
        {curator.known ? (
          <div className="flex items-center gap-2">
            {curator.image ? (
              <img
                src={curator.image}
                alt=""
                className="h-5 w-5 rounded-full object-contain"
              />
            ) : (
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-surface-muted text-[10px] font-bold text-secondary border border-border">
                <span aria-hidden="true">{curator.name.charAt(0)}</span>
              </div>
            )}
            <span className="font-medium text-primary whitespace-nowrap">{curator.name}</span>
          </div>
        ) : (
          <span className="text-secondary">Unavailable</span>
        )}
      </td>

      {/* Risk */}
      <td className="px-4 py-3.5">
        <RiskTierBadge tier={vault.risk_tier} />
      </td>

      {/* APY */}
      <td className="px-4 py-3.5 text-right">
        <div className="relative inline-flex items-center justify-end gap-1.5 font-semibold text-primary tabular-nums">
          <span>
            <span className="sr-only">Net APY: </span>
            {formatApy(netApy)}
          </span>
          {hasRewards && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setShowTooltip((open) => !open);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setShowTooltip(false);
              }}
              aria-expanded={showTooltip}
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              onFocus={() => setShowTooltip(true)}
              onBlur={() => setShowTooltip(false)}
              className="text-blue-500 hover:text-blue-600 transition-colors duration-150 focus:outline-none cursor-pointer"
              aria-label="Rewards details"
            >
              <SparkleIcon className="h-4 w-4" />
            </button>
          )}

          {hasRewards && showTooltip && (
            <div className="absolute right-0 bottom-full mb-2 z-30 w-56 rounded-lg border border-border bg-surface p-3 shadow-popover text-xs space-y-1.5 text-left">
              <div className="flex items-center justify-between border-b border-border-subtle pb-1.5 font-semibold text-primary">
                <span className="flex items-center gap-1.5">
                  <MorphoLogo className="h-4 w-4 rounded-full" />
                  Morpho Rewards
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Base Yield:</span>
                <span className="font-mono text-primary">{formatApy(nativeApy)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Rewards APR:</span>
                <span className="font-mono text-blue-600 font-medium">{formatApy(rewardsApr)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-1.5 font-semibold text-primary">
                <span>Net APY:</span>
                <span className="font-mono text-primary">{formatApy(netApy)}</span>
              </div>
            </div>
          )}
        </div>
        <div className="mt-1 text-[11px] font-normal text-secondary">
          {vault.version === "midnight" ? "Fixed " : "Base "}
          {formatApy(nativeApy)}
          {hasRewards && <> · Rewards {formatApy(rewardsApr)}</>}
        </div>
        <div className="text-[11px] font-normal text-secondary">
          {freshness === "stale" && (
            <span className="mr-1 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">Stale</span>
          )}
          Updated {updatedAgo}
        </div>
      </td>
    </tr>
  );
}
