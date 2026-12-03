"use client";

import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { wadToFraction } from "@/lib/morpho-data/math";
import type { VaultOnchainState } from "@/lib/morpho-data/vault-onchain";
import { formatPercent, formatTokenAmount } from "@/lib/utils/onchain-format";
import type { VaultOpportunity } from "../../types";
import { DetailSection, FactList, Unavailable } from "./DetailSection";
import { OnchainState } from "./OnchainState";

type Query = React.ComponentProps<typeof OnchainState>["query"];

export function VaultOverviewSection({ vault, query, supported }: { vault: VaultOpportunity; query: Query; supported: boolean }) {
  return (
    <DetailSection
      id="overview"
      title="Overview"
      description="Identity and size, read directly from the vault contract."
      aside={query.data && <BlockTag block={query.data.blockNumber} />}
    >
      <OnchainState query={query} supported={supported} rows={6}>
        {(s) => {
          const amount = (value: bigint) => formatTokenAmount(value, s.asset.decimals, s.asset.symbol);
          const liquidShare = s.totalAssets > 0n ? Number((s.liquidAssets * 10_000n) / s.totalAssets) / 10_000 : null;
          const assetMismatch =
            vault.asset?.address !== undefined && vault.asset.address.toLowerCase() !== s.asset.address.toLowerCase();
          return (
            <>
              {assetMismatch && (
                <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                  The on-chain asset does not match the Atlas registry. Treat this vault as unverified.
                </p>
              )}
              <FactList
                items={[
                  { label: "Vault contract", value: <AddressLink address={s.vault} chainId={vault.chain_id} label="Vault" /> },
                  { label: "Vault type", value: "Morpho Vault V1.1 (MetaMorpho)" },
                  { label: "Share token", value: s.shareSymbol ?? <Unavailable /> },
                  {
                    label: "Underlying asset",
                    value: (
                      <span className="inline-flex flex-wrap items-center justify-end gap-2">
                        <span>{s.asset.symbol ?? <Unavailable />}</span>
                        <AddressLink address={s.asset.address} chainId={vault.chain_id} label="Asset" />
                      </span>
                    ),
                  },
                  { label: "Total deposits", value: amount(s.totalAssets) },
                  {
                    label: "Withdrawable now",
                    hint: "Sum of what each market can pay out to this vault",
                    value: (
                      <>
                        {amount(s.liquidAssets)}
                        {liquidShare !== null && <span className="ml-1 text-secondary">({formatPercent(liquidShare, 1)})</span>}
                      </>
                    ),
                  },
                  { label: "Performance fee", value: formatPercent(wadToFraction(s.feeWad), 2) },
                  {
                    label: "Morpho core",
                    value: <AddressLink address={s.morpho} chainId={vault.chain_id} label="Morpho core" />,
                  },
                ]}
              />
            </>
          );
        }}
      </OnchainState>
    </DetailSection>
  );
}

export function VaultStrategySection({ query, supported }: { query: Query; supported: boolean }) {
  return (
    <DetailSection
      id="strategy"
      title="Strategy"
      description="Where new deposits go and the order in which withdrawals are paid."
    >
      <OnchainState query={query} supported={supported} rows={3}>
        {(s) => {
          const label = (m: VaultOnchainState["markets"][number]) =>
            m.isIdle ? "Idle (no lending)" : `${m.collateral?.symbol ?? "Unknown collateral"} collateral`;
          const supplyOrder = s.markets.filter((m) => m.inSupplyQueue);
          return (
            <div className="grid gap-6 text-sm sm:grid-cols-2">
              <div>
                <h3 className="font-semibold text-primary">Deposit order</h3>
                <p className="mt-1 text-secondary">New deposits fill these markets in order, up to each cap.</p>
                {supplyOrder.length > 0 ? (
                  <ol className="mt-3 list-decimal space-y-1 pl-5 text-primary marker:text-muted">
                    {supplyOrder.map((m) => (
                      <li key={m.id}>{label(m)}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-3 text-amber-800">The supply queue is empty, so the vault cannot accept deposits.</p>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-primary">Withdrawal order</h3>
                <p className="mt-1 text-secondary">Withdrawals are paid from these markets in order, while liquidity lasts.</p>
                <ol className="mt-3 list-decimal space-y-1 pl-5 text-primary marker:text-muted">
                  {s.markets.map((m) => (
                    <li key={m.id}>{label(m)}</li>
                  ))}
                </ol>
              </div>
            </div>
          );
        }}
      </OnchainState>
    </DetailSection>
  );
}

export function BlockTag({ block }: { block: bigint }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 text-xs text-secondary tabular-nums">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-positive" />
      On-chain at block {block.toLocaleString("en-US")}
    </span>
  );
}
