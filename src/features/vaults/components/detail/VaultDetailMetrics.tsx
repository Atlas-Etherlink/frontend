"use client";

import React, { useState } from "react";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { formatApy, formatUsdOrUnavailable } from "@/lib/utils/formatters";
import type { VaultOnchainState } from "@/lib/morpho-data/vault-onchain";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import type { VaultOpportunity } from "../../types";
import { getVaultExposures } from "../../utils/vault-helpers";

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

interface VaultDetailMetricsProps {
  vault: VaultOpportunity;
  /** On-chain state takes precedence for size and liquidity; the backend values are used otherwise. */
  onchain?: VaultOnchainState | undefined;
}

export function VaultDetailMetrics({ vault, onchain }: VaultDetailMetricsProps) {
  const [showRewardsTooltip, setShowRewardsTooltip] = useState(false);

  const nativeApy = vault.metrics.native_apy;
  const rewardsApr = vault.metrics.rewards_apr ?? null;
  const hasRewards = vault.metrics.has_rewards === true || rewardsApr !== null;
  const netApy = vault.metrics.net_apy ?? vault.metrics.native_apy;
  const onchainExposures = onchain?.markets
    .filter((m) => !m.isIdle && m.vaultAssets > 0n && m.collateral?.symbol)
    .map((m) => m.collateral!.symbol as string);
  const exposures = onchainExposures && onchainExposures.length > 0 ? onchainExposures : getVaultExposures(vault);
  const tokenAmount = (v: bigint) => formatTokenAmount(v, onchain!.asset.decimals, onchain!.asset.symbol);
  const deposits = onchain ? tokenAmount(onchain.totalAssets) : formatUsdOrUnavailable(vault.metrics.tvl_usd);
  const liquidity = onchain ? tokenAmount(onchain.liquidAssets) : formatUsdOrUnavailable(vault.metrics.liquidity_usd);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-border-subtle">
      {/* Column 1: Total Deposits */}
      <div className="lg:pr-6 flex flex-col justify-between">
        <span className="text-xs sm:text-sm font-medium text-secondary">
          Total Deposits
        </span>
        <div className="mt-2">
          <span className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary tracking-tight tabular-nums">
            {deposits}
          </span>
        </div>
      </div>

      {/* Column 2: Liquidity */}
      <div className="lg:px-6 flex flex-col justify-between">
        <div className="flex items-center gap-1 text-xs sm:text-sm font-medium text-secondary">
          <span>Withdrawable now</span>
          <span
            className="cursor-help opacity-60 hover:opacity-100 transition-opacity"
            title="Assets that can be withdrawn from the vault right now"
          >
            ⓘ
          </span>
        </div>
        <div className="mt-2">
          <span className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary tracking-tight tabular-nums">
            {liquidity}
          </span>
        </div>
      </div>

      {/* Column 3: Exposure */}
      <div className="lg:px-6 flex flex-col justify-between">
        <span className="text-xs sm:text-sm font-medium text-secondary">
          Exposure
        </span>
        <div className="mt-2">
          {exposures.length > 0 ? (
            <>
              <div className="flex -space-x-2 overflow-hidden items-center py-1">
                {exposures.map((tokenSym) => (
                  <div key={tokenSym} className="ring-2 ring-surface rounded-full shadow-2xs" title={tokenSym}>
                    <TokenIcon symbol={tokenSym} className="h-8 w-8 sm:h-9 sm:w-9" />
                  </div>
                ))}
              </div>
              <p className="mt-1 text-xs text-secondary font-medium">{exposures.join(", ")}</p>
            </>
          ) : (
            <span className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary tracking-tight">
              Unavailable
            </span>
          )}
        </div>
      </div>

      {/* Column 4: Net APY */}
      <div className="lg:pl-6 flex flex-col justify-between relative">
        <div className="flex items-center gap-1 text-xs sm:text-sm font-medium text-secondary">
          <span>Net APY</span>
          <span
            className="cursor-help opacity-60 hover:opacity-100 transition-opacity"
            title="Net annualized yield as reported by the data source; unavailable when not verified"
          >
            ⓘ
          </span>
        </div>

        <div className="mt-2">
          <div className="flex items-center gap-2">
            <span className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary tracking-tight tabular-nums">
              {formatApy(netApy)}
            </span>
            {hasRewards && (
            <button
              type="button"
              onFocus={() => setShowRewardsTooltip(true)}
              onBlur={() => setShowRewardsTooltip(false)}
              onMouseEnter={() => setShowRewardsTooltip(true)}
              onMouseLeave={() => setShowRewardsTooltip(false)}
              className="text-blue-500 hover:text-blue-600 transition-colors focus:outline-none cursor-pointer"
              aria-label="Rewards details"
            >
              <SparkleIcon className="h-5 w-5" />
            </button>
            )}
          </div>

          {vault.metrics.has_rewards === true && (
            <p className="mt-1 text-xs text-secondary font-medium flex items-center gap-1">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Rewards reported by Morpho API
            </p>
          )}
        </div>

        {/* APY Breakdown Tooltip Popover */}
        {hasRewards && showRewardsTooltip && (
          <div className="absolute right-0 bottom-full mb-3 z-30 w-64 rounded-2xl border border-border bg-surface p-4 shadow-xl text-xs space-y-2 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border-subtle pb-2 font-semibold text-primary">
              <span className="flex items-center gap-1.5">
                <MorphoLogo className="h-4 w-4 rounded-full" />
                Morpho Rewards
              </span>
            </div>
            <div className="flex justify-between text-secondary">
              <span>Base Yield:</span>
              <span className="font-mono text-primary font-medium">{formatApy(nativeApy)}</span>
            </div>
            <div className="flex justify-between text-secondary">
              <span>Rewards APR:</span>
              <span className="font-mono text-blue-600 font-medium">{formatApy(rewardsApr)}</span>
            </div>
            <div className="flex justify-between border-t border-border-subtle pt-2 font-semibold text-primary">
              <span>Net APY:</span>
              <span className="font-mono text-primary font-medium">{formatApy(netApy)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
