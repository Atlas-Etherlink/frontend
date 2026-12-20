"use client";

import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { formatApy, formatPillUsd, formatUsdOrUnavailable } from "@/lib/utils/formatters";
import type { VaultAnalyticsMarket } from "../../api/get-vaults";

interface VaultMarketAllocationsTableProps {
  chainId: number;
  markets: VaultAnalyticsMarket[];
  weightedLltv: number | null;
  weightedUtilization: number | null;
  fallbackAdapters: unknown[];
  isLoading?: boolean;
}

export function VaultMarketAllocationsTable({
  chainId,
  markets,
  weightedLltv,
  weightedUtilization,
  fallbackAdapters,
  isLoading = false,
}: VaultMarketAllocationsTableProps) {
  return (
    <section id="allocations" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-primary">Market Allocations</h2>
        {(weightedLltv !== null || weightedUtilization !== null) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {weightedLltv !== null && (
              <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 font-medium text-secondary tabular-nums">
                Avg LLTV <strong className="text-primary">{(weightedLltv * 100).toFixed(1)}%</strong>
              </span>
            )}
            {weightedUtilization !== null && (
              <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 font-medium text-secondary tabular-nums">
                Utilization <strong className="text-primary">{(weightedUtilization * 100).toFixed(1)}%</strong>
              </span>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="h-24 animate-pulse rounded-lg bg-surface-muted/60" />
      ) : markets.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead className="border-b border-border-subtle text-xs font-medium text-secondary">
              <tr>
                <th scope="col" className="py-2 pr-4">Collateral</th>
                <th scope="col" className="py-2 px-3">Allocation</th>
                <th scope="col" className="py-2 px-3 text-right">LLTV</th>
                <th scope="col" className="py-2 px-3 text-right">Utilization</th>
                <th scope="col" className="py-2 pl-3 text-right">Supply APY</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {markets.map((m, idx) => {
                const col = m.collateral_symbol ?? "Idle";
                const pct = (m.allocation_pct * 100).toFixed(1);
                const utilPct = m.utilization !== null ? Math.min(100, Math.max(0, m.utilization * 100)) : null;
                return (
                  <tr key={m.market_id || idx}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <TokenIcon symbol={col} className="h-5 w-5" />
                        <span className="font-medium text-primary">{col}</span>
                        {m.loan_symbol && (
                          <span className="text-xs text-secondary">/ {m.loan_symbol}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      <div className="font-medium text-primary">{formatPillUsd(m.allocation_usd)}</div>
                      <div className="text-xs text-secondary">{pct}%</div>
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-primary tabular-nums">
                      {m.lltv !== null ? `${(m.lltv * 100).toFixed(1)}%` : "—"}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {utilPct !== null ? (
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-medium text-primary">{utilPct.toFixed(1)}%</span>
                          <div className="h-1 w-14 overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className={`h-full rounded-full ${utilPct >= 90 ? "bg-amber-500" : "bg-accent"}`}
                              style={{ width: `${utilPct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-secondary">—</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right font-medium text-primary tabular-nums">
                      {m.supply_apy !== null ? formatApy(m.supply_apy) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : fallbackAdapters.length > 0 ? (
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
              {fallbackAdapters.map((item, idx) => {
                const rec = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
                const addr = typeof rec.address === "string" ? rec.address : null;
                const adType = typeof rec.type === "string" ? rec.type : "adapter";
                const usd = typeof rec.assetsUsd === "number" ? rec.assetsUsd : null;
                return (
                  <tr key={addr ?? idx}>
                    <td className="py-2.5 pr-4">
                      {addr ? <AddressLink address={addr} chainId={chainId} label="Adapter" /> : "—"}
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
      ) : (
        <p className="text-sm text-secondary">No market allocations reported.</p>
      )}
    </section>
  );
}
