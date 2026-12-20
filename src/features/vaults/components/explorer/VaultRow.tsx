"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { formatApy, formatNativeAmount, formatPillUsd, shortAddress } from "@/lib/utils/formatters";
import type { VaultOpportunity } from "../../types";
import { getCurator, getVaultExposures } from "../../utils/vault-helpers";
import { PoolVersionBadge } from "../PoolVersionBadge";

const MAX_VISIBLE_EXPOSURES = 4;

function NetworkIcon({ chainId }: { chainId: number }) {
  const label = chainId === 42793 ? "Tezos X" : chainDisplayName(chainId);
  const src =
    chainId === 42793
      ? "/tokens/etherlink.svg"
      : chainId === 8453
        ? "/tokens/base.svg"
        : "/tokens/eth.svg";
  return (
    <span
      title={label}
      className="inline-flex h-6 w-6 items-center justify-center rounded-md"
    >
      <img
        src={src}
        alt={label}
        className={chainId === 8453 ? "h-4 w-4 rounded-[3px] object-contain" : "h-4.5 w-4.5 object-contain"}
      />
    </span>
  );
}

function SparkleIcon({ className = "w-3.5 h-3.5 text-blue-500" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
      <path d="M19 17L19.8 19.2L22 20L19.8 20.8L19 23L18.2 20.8L16 20L18.2 19.2L19 17Z" />
    </svg>
  );
}

export function VaultRow({
  vault,
  interactive = true,
}: {
  vault: VaultOpportunity;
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
  const visibleExposures = exposures.slice(0, MAX_VISIBLE_EXPOSURES);
  const extraExposureCount = Math.max(0, exposures.length - MAX_VISIBLE_EXPOSURES);
  const curator = getCurator(vault);
  const detailHref = `/vaults/${vault.chain_id}/${vault.vault_address}`;

  const depositsPrimary =
    vault.metrics.total_assets_tokens != null
      ? formatNativeAmount(vault.metrics.total_assets_tokens, assetSymbol)
      : vault.metrics.tvl_usd != null
        ? formatPillUsd(vault.metrics.tvl_usd)
        : "—";
  const depositsUsdPill =
    vault.metrics.total_assets_tokens != null && vault.metrics.tvl_usd != null
      ? formatPillUsd(vault.metrics.tvl_usd)
      : null;

  const liquidityPrimary =
    vault.metrics.liquidity_tokens != null
      ? formatNativeAmount(vault.metrics.liquidity_tokens, assetSymbol)
      : vault.metrics.liquidity_usd != null
        ? formatPillUsd(vault.metrics.liquidity_usd)
        : "—";
  const liquidityUsdPill =
    vault.metrics.liquidity_tokens != null && vault.metrics.liquidity_usd != null
      ? formatPillUsd(vault.metrics.liquidity_usd)
      : null;

  return (
    <tr
      onClick={interactive ? () => router.push(detailHref) : undefined}
      className={`group/row border-b border-border-subtle last:border-b-0 transition-colors duration-150 ${
        interactive ? "hover:bg-surface-muted/50 cursor-pointer" : ""
      }`}
    >
      {/* Network */}
      <td className="px-4 py-4 text-center">
        <NetworkIcon chainId={vault.chain_id} />
      </td>

      {/* Vault */}
      <td className="px-4 py-4">
        <div className="flex items-center gap-2.5">
          <TokenIcon symbol={assetSymbol} vaultName={vaultName} className="h-6 w-6" />
          <div className="flex min-w-0 items-center gap-2">
            {interactive ? (
              <Link
                href={detailHref}
                onClick={(event) => event.stopPropagation()}
                className="truncate rounded-md font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {vaultName}
              </Link>
            ) : (
              <span className="truncate font-medium text-primary">{vaultName}</span>
            )}
            <PoolVersionBadge version={vault.version} />
          </div>
        </div>
      </td>

      {/* Deposits */}
      <td className="px-4 py-4">
        <div className="font-medium text-primary tabular-nums whitespace-nowrap">{depositsPrimary}</div>
        {depositsUsdPill && (
          <span className="mt-1 inline-block rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-secondary tabular-nums">
            {depositsUsdPill}
          </span>
        )}
      </td>

      {/* Liquidity */}
      <td className="px-4 py-4">
        <div className="font-medium text-primary tabular-nums whitespace-nowrap">{liquidityPrimary}</div>
        {liquidityUsdPill && (
          <span className="mt-1 inline-block rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-secondary tabular-nums">
            {liquidityUsdPill}
          </span>
        )}
      </td>

      {/* Exposure */}
      <td className="px-4 py-4">
        {visibleExposures.length > 0 ? (
          <div className="flex items-center">
            <div className="flex -space-x-1.5 items-center">
              {visibleExposures.map((tokenSym) => (
                <div
                  key={tokenSym}
                  className="rounded-full bg-surface ring-2 ring-surface"
                  title={tokenSym}
                >
                  <TokenIcon symbol={tokenSym} className="h-5 w-5" />
                </div>
              ))}
            </div>
            {extraExposureCount > 0 && (
              <span
                title={exposures.slice(MAX_VISIBLE_EXPOSURES).join(", ")}
                className="ml-1.5 text-xs font-medium text-secondary tabular-nums"
              >
                +{extraExposureCount}
              </span>
            )}
          </div>
        ) : (
          <span className="text-secondary">—</span>
        )}
      </td>

      {/* Curator */}
      <td className="px-4 py-4">
        {curator.known ? (
          <div className="flex items-center gap-2 max-w-[160px]" title={curator.name}>
            {curator.image ? (
              <img
                src={curator.image}
                alt=""
                className="h-5 w-5 shrink-0 rounded-full object-contain"
              />
            ) : (
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-surface-muted text-[10px] font-bold text-secondary border border-border">
                <span aria-hidden="true">{curator.name.charAt(0)}</span>
              </div>
            )}
            <span className="truncate font-medium text-primary">{curator.name}</span>
          </div>
        ) : (
          <span className="text-secondary">—</span>
        )}
      </td>

      {/* APY */}
      <td className="px-4 py-4 text-right">
        <div className="relative inline-flex items-center justify-end gap-1.5 font-medium text-primary tabular-nums whitespace-nowrap">
          <span>
            <span className="sr-only">Net APY: </span>
            {netApy != null ? formatApy(netApy) : "—"}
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
            <div className="absolute right-0 bottom-full mb-2 z-30 w-52 rounded-lg border border-border bg-surface p-3 shadow-popover text-xs space-y-1.5 text-left">
              <div className="flex justify-between text-secondary">
                <span>Base APY</span>
                <span className="font-mono text-primary">{formatApy(nativeApy)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Rewards APR</span>
                <span className="font-mono font-medium text-blue-600">+{formatApy(rewardsApr)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-1.5 font-semibold text-primary">
                <span>Total APY</span>
                <span className="font-mono text-primary">{formatApy(netApy)}</span>
              </div>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}
