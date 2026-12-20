"use client";

import { useQuery } from "@tanstack/react-query";
import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { explorerAddressUrl } from "@/lib/chain-config/explorer";
import { morphoV2Adapter } from "@/lib/protocol-adapters";
import { formatUsdOrUnavailable } from "@/lib/utils/formatters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import type { VaultOpportunity } from "../../types";
import { MerklRewardsPanel } from "../rewards/MerklRewardsPanel";
import { CrossChainActionRail } from "./CrossChainActionRail";
import { DetailSection } from "./DetailSection";
import { VaultDetailHeader } from "./VaultDetailHeader";

export function MorphoV2DetailView({ vault }: { vault: VaultOpportunity }) {
  const decimals = vault.asset?.decimals ?? 6;
  const symbol = vault.asset?.symbol ?? "Asset";

  const detailQuery = useQuery({
    queryKey: ["atlas", "morpho-v2-detail", vault.chain_id, vault.vault_address.toLowerCase()],
    queryFn: () => morphoV2Adapter.fetchDetail(vault.chain_id, vault.vault_address),
    staleTime: 30_000,
    retry: 1,
  });

  const d = detailQuery.data;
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

          <DetailSection id="allocations" title="Adapters">
            {rawAdapters.length === 0 ? (
              <p className="text-sm text-secondary">No adapters reported.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-border-subtle text-xs text-secondary">
                    <tr>
                      <th scope="col" className="py-2 pr-4 font-medium">Adapter</th>
                      <th scope="col" className="py-2 px-4 font-medium">Type</th>
                      <th scope="col" className="py-2 pl-4 font-medium text-right">Allocated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {rawAdapters.map((item, idx) => {
                      const rec = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
                      const addr = typeof rec.address === "string" ? rec.address : null;
                      const adType = typeof rec.type === "string" ? rec.type : "adapter";
                      const usd = typeof rec.assetsUsd === "number" ? rec.assetsUsd : null;
                      return (
                        <tr key={addr ?? idx}>
                          <td className="py-2.5 pr-4">
                            {addr ? <AddressLink address={addr} chainId={vault.chain_id} label="Adapter" /> : "—"}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-secondary">{adType}</td>
                          <td className="py-2.5 pl-4 text-right tabular-nums font-medium text-primary">
                            {formatUsdOrUnavailable(usd)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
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
