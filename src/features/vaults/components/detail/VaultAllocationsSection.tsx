"use client";

import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { wadToFraction } from "@/lib/morpho-data/math";
import { formatPercent, formatTokenAmount } from "@/lib/utils/onchain-format";
import { DetailSection, Unavailable } from "./DetailSection";
import { OnchainState } from "./OnchainState";

type Query = React.ComponentProps<typeof OnchainState>["query"];

/** Utilization above this leaves little room for withdrawals. */
const HIGH_UTILIZATION = 0.9;
/** A cap at or above 1e24 base units is treated as "no practical limit" for display. */
const UNLIMITED_CAP = 10n ** 24n;

export function VaultAllocationsSection({ chainId, query, supported }: { chainId: number; query: Query; supported: boolean }) {
  return (
    <DetailSection
      id="allocations"
      title="Allocations"
      description="Each Morpho market this vault lends into, in withdrawal order."
    >
      <OnchainState query={query} supported={supported} rows={5}>
        {(s) => {
          const amount = (v: bigint) => formatTokenAmount(v, s.asset.decimals, s.asset.symbol);
          return (
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-[820px] text-left text-sm">
                <caption className="sr-only">Vault allocations by Morpho market</caption>
                <thead className="text-xs text-secondary">
                  <tr className="border-b border-border-subtle">
                    <th scope="col" className="py-2.5 pr-4 font-semibold">Market</th>
                    <th scope="col" className="py-2.5 pr-4 font-semibold">Allocation</th>
                    <th scope="col" className="py-2.5 pr-4 text-right font-semibold">Supply cap</th>
                    <th scope="col" className="py-2.5 pr-4 text-right font-semibold">LLTV</th>
                    <th scope="col" className="py-2.5 pr-4 text-right font-semibold">Utilization</th>
                    <th scope="col" className="py-2.5 pr-4 text-right font-semibold">Withdrawable now</th>
                    <th scope="col" className="py-2.5 font-semibold">Oracle</th>
                  </tr>
                </thead>
                <tbody>
                  {s.markets.map((m) => {
                    const share = s.totalAssets > 0n ? Number((m.vaultAssets * 10_000n) / s.totalAssets) / 10_000 : 0;
                    const utilization = wadToFraction(m.utilizationWad);
                    const collateral = m.collateral?.symbol ?? null;
                    return (
                      <tr key={m.id} className="border-b border-border-subtle last:border-b-0 align-top">
                        <th scope="row" className="py-3 pr-4 font-medium text-primary">
                          {m.isIdle ? (
                            <span className="text-secondary">Idle (no lending)</span>
                          ) : (
                            <span className="flex items-center gap-2">
                              <TokenIcon symbol={collateral ?? "?"} className="h-5 w-5" />
                              <span>
                                {collateral ?? <Unavailable>Unknown collateral</Unavailable>}
                                <span className="font-normal text-muted"> / {s.asset.symbol ?? "asset"}</span>
                              </span>
                            </span>
                          )}
                          <span className="mt-1 flex flex-wrap gap-1">
                            {!m.inSupplyQueue && <Tag>Not receiving deposits</Tag>}
                            {m.removableAt > 0n && <Tag tone="warning">Scheduled for removal</Tag>}
                            {m.pendingCap && <Tag tone="warning">Cap change pending</Tag>}
                          </span>
                        </th>
                        <td className="py-3 pr-4 tabular-nums">
                          <div className="font-medium text-primary">{amount(m.vaultAssets)}</div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div
                              className="h-1.5 w-24 overflow-hidden rounded-xs bg-surface-muted"
                              role="img"
                              aria-label={`${formatPercent(share, 1)} of vault`}
                            >
                              <div className="h-full rounded-xs bg-accent" style={{ width: `${Math.min(100, share * 100)}%` }} />
                            </div>
                            <span className="text-xs text-secondary">{formatPercent(share, 1)}</span>
                          </div>
                          {!m.isIdle && m.supplyApy != null && (
                            <div className="mt-1 text-xs text-secondary">
                              Market APY: <span className="font-medium text-primary">{formatPercent(m.supplyApy, 2)}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-primary">
                          {m.cap >= UNLIMITED_CAP ? (
                            <span className="text-secondary">No practical limit</span>
                          ) : m.cap === 0n ? (
                            <span className="text-amber-800">0 (closed to new deposits)</span>
                          ) : (
                            amount(m.cap)
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-primary">
                          {m.isIdle ? <Unavailable>—</Unavailable> : formatPercent(wadToFraction(m.lltvWad), 1)}
                        </td>
                        <td className={`py-3 pr-4 text-right tabular-nums ${utilization >= HIGH_UTILIZATION ? "font-semibold text-amber-800" : "text-primary"}`}>
                          {m.isIdle ? <Unavailable>—</Unavailable> : formatPercent(utilization, 1)}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-primary">{amount(m.withdrawableNow)}</td>
                        <td className="py-3">
                          {m.oracle ? <AddressLink address={m.oracle} chainId={chainId} label="Oracle" /> : <Unavailable>—</Unavailable>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-muted text-pretty">
                Amounts use each market&rsquo;s last update and exclude interest accrued since. Oracles are listed by address
                only; their price sources have not been reviewed by Atlas.
              </p>
            </div>
          );
        }}
      </OnchainState>
    </DetailSection>
  );
}

function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "warning" }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
        tone === "warning" ? "bg-amber-100 text-amber-900" : "bg-surface-muted text-secondary"
      }`}
    >
      {children}
    </span>
  );
}
