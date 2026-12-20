"use client";

import { useQuery } from "@tanstack/react-query";
import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { explorerAddressUrl } from "@/lib/chain-config/explorer";
import { morphoV2Adapter } from "@/lib/protocol-adapters";
import { formatApy, formatUsdOrUnavailable } from "@/lib/utils/formatters";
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
          <DetailSection
            id="overview"
            title="Vault V2 Overview & Fees"
            description="Morpho Vault V2 separates curation into modular adapters with distinct performance and management fees."
          >
            <dl className="grid gap-4 sm:grid-cols-3 text-sm">
              <div>
                <dt className="text-xs text-secondary">Catalog TVL</dt>
                <dd className="mt-1 font-semibold text-primary tabular-nums">{formatUsdOrUnavailable(vault.metrics.tvl_usd)}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Catalog Liquidity</dt>
                <dd className="mt-1 font-semibold text-primary tabular-nums">
                  {formatUsdOrUnavailable(vault.metrics.liquidity_usd)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Net APY (incl. rewards)</dt>
                <dd className="mt-1 font-semibold text-primary tabular-nums">
                  {formatApy(vault.metrics.net_apy ?? vault.metrics.native_apy)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Performance Fee (cap 50%)</dt>
                <dd className="mt-1 font-medium text-primary tabular-nums">
                  {perfFee !== null && perfFee !== undefined ? `${(perfFee * 100).toFixed(2)}%` : "Unavailable"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Management Fee (cap 5%/yr)</dt>
                <dd className="mt-1 font-medium text-primary tabular-nums">
                  {mgmtFee !== null && mgmtFee !== undefined ? `${(mgmtFee * 100).toFixed(2)}%` : "Unavailable"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-secondary">Live Withdrawable ({symbol})</dt>
                <dd className="mt-1 font-medium text-primary tabular-nums">
                  {d ? formatTokenAmount(d.withdrawableAssets, decimals, symbol) : detailQuery.isLoading ? "Loading…" : "Unavailable"}
                </dd>
              </div>
              {d && (
                <>
                  <div>
                    <dt className="text-xs text-secondary">Allocated Assets</dt>
                    <dd className="mt-1 font-medium text-primary tabular-nums">
                      {formatTokenAmount(d.allocatedAssets, decimals, symbol)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Idle Buffer</dt>
                    <dd className="mt-1 font-medium text-primary tabular-nums">
                      {formatTokenAmount(d.idleAssets, decimals, symbol)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Indexed Block ({chainDisplayName(vault.chain_id)})</dt>
                    <dd className="mt-1 font-mono text-xs text-primary">{d.lastIndexedBlock.toLocaleString()}</dd>
                  </div>
                </>
              )}
            </dl>
          </DetailSection>

          <DetailSection
            id="allocations"
            title="Vault V2 Adapters & Liquidity Options"
            description="Vault V2 allocates capital through typed adapters (Morpho Market V1, Midnight Fixed-Rate Adapter, etc.)."
          >
            {rawAdapters.length === 0 && (!d || d.adapterPenalties.length === 0) ? (
              <p className="text-sm text-secondary">No adapter breakdown reported by the catalog snapshot.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-border text-xs text-secondary">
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
                            {addr ? <AddressLink address={addr} chainId={vault.chain_id} label="Adapter" /> : "Unknown"}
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

          <DetailSection
            id="risk"
            title="Governance Roles & Risk Disclosures"
            description="Verify roles, fee recipients, and Vault V2 mechanics before committing funds."
          >
            <div className="space-y-4 text-sm">
              {d && (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-secondary">Owner</dt>
                    <dd className="mt-1">{d.owner ? <AddressLink address={d.owner} chainId={vault.chain_id} label="Owner" /> : "Unset"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Curator</dt>
                    <dd className="mt-1">
                      {d.curator ? <AddressLink address={d.curator} chainId={vault.chain_id} label="Curator" /> : "Unset"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Factory</dt>
                    <dd className="mt-1">
                      {d.factoryAddress ? (
                        <AddressLink address={d.factoryAddress} chainId={vault.chain_id} label="V2 Factory" />
                      ) : (
                        "Unavailable"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-secondary">Screening Policy</dt>
                    <dd className="mt-1 font-mono text-xs text-primary">{vault.policy_version ?? "atlas.vault-review.v1-draft"}</dd>
                  </div>
                </dl>
              )}
              <ul className="list-disc pl-5 space-y-1.5 text-secondary">
                <li>
                  <strong>Vault V2 ERC-4626 limit getters:</strong> Morpho Vault V2 returns{" "}
                  <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs text-primary">0</code> on{" "}
                  <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs text-primary">maxDeposit</code>{" "}
                  and{" "}
                  <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs text-primary">maxWithdraw</code>{" "}
                  by design; Atlas derives liquidity from V2 withdrawable state and simulates every call on-chain before
                  signing.
                </li>
                <li>
                  <strong>Cross-chain execution boundary:</strong> Cross-chain deposits route via Relay or LI.FI and mint V2
                  shares directly to your{" "}
                  <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs text-primary">0x</code> wallet on{" "}
                  {chainDisplayName(vault.chain_id)}. Withdrawals execute directly on {chainDisplayName(vault.chain_id)}.
                </li>
              </ul>
            </div>
          </DetailSection>

          <DetailSection
            id="rewards"
            title="Merkl v4 Rewards"
            description="Vault V2 campaign incentives and forwarded market rewards are distributed via Merkl."
          >
            <div className="space-y-4">
              {(vault.metrics.rewards ?? []).length > 0 && (
                <ul className="space-y-1.5 text-sm">
                  {(vault.metrics.rewards ?? []).map((r, idx) => (
                    <li key={r.asset?.address ?? idx} className="flex justify-between">
                      <span className="font-medium text-primary">{r.asset?.symbol ?? "Reward Token"}</span>
                      <span className="tabular-nums text-secondary">
                        {r.supplyApr !== undefined ? `${(r.supplyApr * 100).toFixed(2)}% APR` : "APR unavailable"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <MerklRewardsPanel filterChainId={vault.chain_id} />
            </div>
          </DetailSection>

          <DetailSection id="activity" title="Explorer & Verification">
            {explorerAddressUrl(vault.chain_id, vault.vault_address) && (
              <a
                href={explorerAddressUrl(vault.chain_id, vault.vault_address)!}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-primary underline underline-offset-2 hover:text-accent"
              >
                Inspect Vault V2 contract on {chainDisplayName(vault.chain_id)} explorer
              </a>
            )}
          </DetailSection>
        </div>
      </div>
    </div>
  );
}
