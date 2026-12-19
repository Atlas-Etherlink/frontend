"use client";

import Link from "next/link";
import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import type { VaultOnchainState } from "@/lib/morpho-data/vault-onchain";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { shortAddress } from "@/lib/utils/formatters";
import type { VaultOpportunity } from "../../types";
import { getCurator } from "../../utils/vault-helpers";
import { PoolVersionBadge } from "../PoolVersionBadge";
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
      <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary">
        <img src="/tokens/etherlink.svg" alt="Etherlink" className="h-3.5 w-3.5 object-contain" />
        <span>Etherlink</span>
      </span>
    );
  }

  if (chainId === 8453 || network?.toLowerCase().includes("base")) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary">
        <span className="h-2.5 w-2.5 rounded-full bg-[#0052FF]" />
        <span>Base</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary">
      <svg viewBox="0 0 32 32" className="h-3.5 w-3.5">
        <path d="M16 4L9 16.22l7 3.35 7-3.35L16 4z" fill="#343434" />
        <path d="M16 21.97v6.03L23 17.62 16 21.97z" fill="#343434" />
        <path d="M16 28v-6.03L9 17.62 16 28z" fill="#343434" />
      </svg>
      <span>Ethereum</span>
    </span>
  );
}

export function VaultDetailHeader({ vault, onchain }: { vault: VaultOpportunity; onchain?: VaultOnchainState | undefined }) {
  const assetSymbol = vault.asset?.symbol ?? "Asset";
  const vaultName = vault.name ?? vault.symbol ?? shortAddress(vault.vault_address);
  const curator = getCurator(vault);

  // Factual summary only; no marketing claims about strategy or collateral quality.
  const description =
    vault.version === "v1.1" && vault.chain_id === 42793
      ? `Morpho Vault V1.1 (MetaMorpho) on Tezos X (Etherlink EVM). Underlying asset: ${assetSymbol}.`
      : `Morpho Vault ${vault.version.toUpperCase()}. Underlying asset: ${assetSymbol}.`;

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm font-medium text-secondary">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 transition-colors duration-150 hover:text-primary"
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
        <span className="font-normal text-secondary/50">/</span>
        <span className="max-w-xs truncate font-semibold text-primary sm:max-w-md">{vaultName}</span>
      </nav>

      <div className="rounded-lg border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="shrink-0">
            <TokenIcon
              symbol={assetSymbol}
              vaultName={vaultName}
              className="h-10 w-10 sm:h-12 sm:w-12"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                {vaultName}
              </h1>
              <RiskTierBadge tier={vault.risk_tier} />
              <PoolVersionBadge version={vault.version} />
              {vault.version === "v2" && vault.metrics.has_midnight_adapter && (
                <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  Midnight Adapter
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1">
                <AddressLink address={vault.vault_address} chainId={vault.chain_id} label="Vault" />
              </span>

              <NetworkIcon chainId={vault.chain_id} network={vault.chain_network} />

              {curator.known && (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 font-medium text-primary">
                {curator.image ? (
                  <img
                    src={curator.image}
                    alt=""
                    className="h-3.5 w-3.5 rounded-full object-contain"
                  />
                ) : (
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary/15 text-[9px]">
                    {curator.name.charAt(0)}
                  </span>
                )}
                <span>{curator.name}</span>
              </div>
              )}

              <div className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 font-medium text-primary">
                <TokenIcon symbol={assetSymbol} className="h-3.5 w-3.5" />
                <span>{assetSymbol}</span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-secondary">
              {description}
            </p>
          </div>
        </div>

        <hr className="my-5 border-border-subtle" />

        <VaultDetailMetrics vault={vault} onchain={onchain} />
      </div>
    </div>
  );
}
