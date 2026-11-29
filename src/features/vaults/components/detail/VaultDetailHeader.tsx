"use client";

import Link from "next/link";
import React, { useState } from "react";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { shortAddress } from "@/lib/utils/formatters";
import type { VaultOpportunity } from "../../types";
import { getCurator } from "../../utils/vault-helpers";
import { RiskTierBadge } from "../RiskTierBadge";
import { VaultDetailMetrics } from "./VaultDetailMetrics";

function NetworkIcon({
  chainId,
  network,
}: {
  chainId?: number | undefined;
  network?: string | null | undefined;
}) {
  if (chainId === 42793 || network?.toLowerCase().includes("etherlink")) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary border border-border-subtle shadow-2xs">
        <img src="/tokens/etherlink.svg" alt="Etherlink" className="h-3.5 w-3.5 object-contain" />
        <span>Etherlink</span>
      </span>
    );
  }

  if (chainId === 8453 || network?.toLowerCase().includes("base")) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary border border-border-subtle shadow-2xs">
        <span className="h-3 w-3 rounded-full bg-[#0052FF]" />
        <span>Base</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary border border-border-subtle shadow-2xs">
      <svg viewBox="0 0 32 32" className="h-3.5 w-3.5">
        <path d="M16 4L9 16.22l7 3.35 7-3.35L16 4z" fill="#343434" />
        <path d="M16 21.97v6.03L23 17.62 16 21.97z" fill="#343434" />
        <path d="M16 28v-6.03L9 17.62 16 28z" fill="#343434" />
      </svg>
      <span>Ethereum</span>
    </span>
  );
}

function getExplorerUrl(chainId: number, address: string): string {
  if (chainId === 42793) {
    return `https://explorer.etherlink.com/address/${address}`;
  }
  if (chainId === 8453) {
    return `https://basescan.org/address/${address}`;
  }
  return `https://etherscan.io/address/${address}`;
}

export function VaultDetailHeader({ vault }: { vault: VaultOpportunity }) {
  const [copied, setCopied] = useState(false);

  const assetSymbol = vault.asset?.symbol ?? "USDC";
  const vaultName = vault.name ?? vault.symbol ?? shortAddress(vault.vault_address);
  const curator = getCurator(vault);
  const explorerUrl = getExplorerUrl(vault.chain_id, vault.vault_address);

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(vault.vault_address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Factual summary only; no marketing claims about strategy or collateral quality.
  const description =
    vault.version === "v1.1" && vault.chain_id === 42793
      ? `Morpho Vault V1.1 (MetaMorpho) on Tezos X (Etherlink EVM). Underlying asset: ${assetSymbol}.`
      : `Morpho Vault ${vault.version.toUpperCase()}. Underlying asset: ${assetSymbol}.`;

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-secondary font-medium">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 hover:text-primary transition-colors"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span>Vaults</span>
        </Link>
        <span className="text-secondary/50 font-normal">/</span>
        <span className="text-primary font-semibold truncate max-w-xs sm:max-w-md">{vaultName}</span>
      </nav>

      {/* Main Header Container Card */}
      <div className="rounded-3xl border border-border/80 bg-surface p-6 sm:p-8 shadow-pill backdrop-blur-xs">
        {/* Top Info Row */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          {/* Large Token Logo */}
          <div className="shrink-0">
            <TokenIcon
              symbol={assetSymbol}
              vaultName={vaultName}
              className="h-16 w-16 sm:h-20 sm:w-20"
            />
          </div>

          {/* Title & Metadata Badges */}
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl tracking-tight text-primary font-normal">
                {vaultName}
              </h1>
              <RiskTierBadge tier={vault.risk_tier} />
              {vault.version === "v2" && (
                <span className="rounded-full bg-blue-600 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-white shadow-2xs">
                  V2
                </span>
              )}
            </div>

            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
              {/* Address with Explorer Link & Copy */}
              <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-mono text-secondary border border-border-subtle">
                <a
                  href={explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary inline-flex items-center gap-1 transition-colors"
                  title="View on block explorer"
                >
                  <span>{shortAddress(vault.vault_address)}</span>
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="hover:text-primary transition-colors text-[11px] cursor-pointer"
                  title="Copy address"
                >
                  <span aria-hidden="true">{copied ? "✓" : "📋"}</span>
                  <span className="sr-only">{copied ? "Address copied" : "Copy address"}</span>
                </button>
              </div>

              {/* Chain Network Badge */}
              <NetworkIcon chainId={vault.chain_id} network={vault.chain_network} />

              {/* Curator Badge */}
              {curator.known && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-medium text-primary border border-border-subtle shadow-2xs">
                {curator.image ? (
                  <img
                    src={curator.image}
                    alt=""
                    className="h-3.5 w-3.5 rounded-full object-contain"
                  />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full bg-primary/20 flex items-center justify-center text-[9px]">
                    {curator.name.charAt(0)}
                  </span>
                )}
                <span>{curator.name}</span>
              </div>
              )}

              {/* Asset Badge */}
              <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-medium text-primary border border-border-subtle shadow-2xs">
                <TokenIcon symbol={assetSymbol} className="h-3.5 w-3.5" />
                <span>{assetSymbol}</span>
              </div>
            </div>

            {/* Vault Description */}
            <p className="text-sm sm:text-base text-secondary leading-relaxed pt-1">
              {description}
            </p>
          </div>
        </div>

        {/* Divider */}
        <hr className="my-6 sm:my-8 border-border-subtle" />

        {/* Bottom 4-Column Metric Grid */}
        <VaultDetailMetrics vault={vault} />
      </div>
    </div>
  );
}
