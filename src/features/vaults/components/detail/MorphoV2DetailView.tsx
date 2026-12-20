"use client";

import { useQuery } from "@tanstack/react-query";
import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { explorerAddressUrl } from "@/lib/chain-config/explorer";
import { morphoV2Adapter } from "@/lib/protocol-adapters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { getVaultAnalytics } from "../../api/get-vaults";
import type { VaultOpportunity } from "../../types";
import { MerklRewardsPanel } from "../rewards/MerklRewardsPanel";
import { CrossChainActionRail } from "./CrossChainActionRail";
import { DetailSection } from "./DetailSection";
import { VaultDetailHeader } from "./VaultDetailHeader";
import { VaultMarketAllocationsTable } from "./VaultMarketAllocationsTable";
import { VaultPerformanceChart } from "./VaultPerformanceChart";

export function MorphoV2DetailView({ vault }: { vault: VaultOpportunity }) {
  const decimals = vault.asset?.decimals ?? 6;
  const symbol = vault.asset?.symbol ?? "Asset";

  const detailQuery = useQuery({
    queryKey: ["atlas", "morpho-v2-detail", vault.chain_id, vault.vault_address.toLowerCase()],
    queryFn: () => morphoV2Adapter.fetchDetail(vault.chain_id, vault.vault_address),
    staleTime: 30_000,
    retry: 1,
  });

  const analyticsQuery = useQuery({
    queryKey: ["atlas", "morpho-v2-analytics", vault.chain_id, vault.vault_address.toLowerCase()],
    queryFn: () => getVaultAnalytics(vault.chain_id, vault.vault_address),
    staleTime: 120_000,
    retry: 1,
  });

  const d = detailQuery.data;
  const a = analyticsQuery.data;
  const perfFee = d?.performanceFeeRatio ?? vault.metrics.performance_fee ?? null;
  const mgmtFee = d?.managementFeeRatio ?? vault.metrics.management_fee ?? null;
  const rawAdapters = Array.isArray(vault.allocations) ? vault.allocations : [];

  return (
    <div className="space-y-6">
      <VaultDetailHeader vault={vault} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="lg:col-start-2 lg:row-start-1 lg:self-stretch">
          <CrossChainActionRail vault={vault} v2Detail={d} />
        </div>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <VaultPerformanceChart
            apyHistory={a?.apy_history ?? []}
            tvlHistory={a?.tvl_history ?? []}
            isLoading={analyticsQuery.isLoading}
          />

          <VaultMarketAllocationsTable
            chainId={vault.chain_id}
            markets={a?.markets ?? []}
            weightedLltv={a?.weighted_lltv ?? null}
            weightedUtilization={a?.weighted_utilization ?? null}
            fallbackAdapters={rawAdapters}
            isLoading={analyticsQuery.isLoading}
          />

          <DetailSection id="overview" title="Fees & Liquidity">
            <dl className="grid gap-4 sm:grid-cols-3 text-sm">
              <div>
                <dt className="text-xs text-secondary">Performance Fee</dt>
                <dd className="mt-1 font-semibold text-primary tabular-nums">
                  {perfFee !== null ? `${(perfFee * 100).toFixed(2)}%` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Management Fee</dt>
                <dd className="mt-1 font-semibold text-primary tabular-nums">
                  {mgmtFee !== null ? `${(mgmtFee * 100).toFixed(2)}% / yr` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Withdrawable ({symbol})</dt>
                <dd className="mt-1 font-semibold text-primary tabular-nums">
                  {d ? formatTokenAmount(d.withdrawableAssets, decimals, symbol) : detailQuery.isLoading ? "…" : "—"}
                </dd>
              </div>
              {d && (
                <>
                  <div>
                    <dt className="text-xs text-secondary">Allocated</dt>
                    <dd className="mt-1 font-medium text-primary tabular-nums">
                      {formatTokenAmount(d.allocatedAssets, decimals, symbol)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Idle</dt>
                    <dd className="mt-1 font-medium text-primary tabular-nums">
                      {formatTokenAmount(d.idleAssets, decimals, symbol)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Block ({chainDisplayName(vault.chain_id)})</dt>
                    <dd className="mt-1 font-mono text-xs text-primary">{d.lastIndexedBlock.toLocaleString()}</dd>
                  </div>
                </>
              )}
            </dl>
          </DetailSection>

          <DetailSection id="rewards" title="Rewards">
            <div className="space-y-4">
              {(vault.metrics.rewards ?? []).length > 0 && (
                <ul className="space-y-1.5 text-sm">
                  {(vault.metrics.rewards ?? []).map((r, idx) => (
                    <li key={r.asset?.address ?? idx} className="flex justify-between">
                      <span className="font-medium text-primary">{r.asset?.symbol ?? "Reward"}</span>
                      <span className="tabular-nums text-secondary">
                        {r.supplyApr !== undefined ? `${(r.supplyApr * 100).toFixed(2)}% APR` : "—"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <MerklRewardsPanel filterChainId={vault.chain_id} />
            </div>
          </DetailSection>

          <DetailSection id="risk" title="Governance">
            <div className="space-y-4 text-sm">
              {d && (
                <dl className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-secondary">Owner</dt>
                    <dd className="mt-1">
                      {d.owner ? <AddressLink address={d.owner} chainId={vault.chain_id} label="Owner" /> : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Curator</dt>
                    <dd className="mt-1">
                      {d.curator ? <AddressLink address={d.curator} chainId={vault.chain_id} label="Curator" /> : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Factory</dt>
                    <dd className="mt-1">
                      {d.factoryAddress ? (
                        <AddressLink address={d.factoryAddress} chainId={vault.chain_id} label="Factory" />
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                </dl>
              )}
              {explorerAddressUrl(vault.chain_id, vault.vault_address) && (
                <a
                  href={explorerAddressUrl(vault.chain_id, vault.vault_address)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-semibold text-primary underline underline-offset-2 hover:text-accent"
                >
                  View contract on {chainDisplayName(vault.chain_id)} explorer ↗
                </a>
              )}
            </div>
          </DetailSection>
        </div>
      </div>
    </div>
  );
}
