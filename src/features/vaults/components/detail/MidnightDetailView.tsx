"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import React, { useState } from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { morphoMidnightAdapter } from "@/lib/protocol-adapters";
import { formatApy, formatUsdOrUnavailable } from "@/lib/utils/formatters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { parseAmountInput } from "@/lib/vault-actions/amount";
import { useTxWallet } from "../../hooks/useTxWallet";
import type { VaultOpportunity } from "../../types";
import { PoolVersionBadge } from "../PoolVersionBadge";
import { MerklRewardsPanel } from "../rewards/MerklRewardsPanel";
import { DetailSection } from "./DetailSection";

export function MidnightDetailView({ vault }: { vault: VaultOpportunity }) {
  const marketId = vault.market_id ?? vault.vault_address;
  const loanSymbol = vault.asset?.symbol ?? "Token";
  const loanDecimals = vault.asset?.decimals ?? 6;
  const wallet = useTxWallet(vault.chain_id);
  const account = wallet.account;

  const [amountInput, setAmountInput] = useState("");
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["atlas", "midnight-detail", vault.chain_id, marketId.toLowerCase()],
    queryFn: () => morphoMidnightAdapter.fetchDetail(vault.chain_id, marketId),
    staleTime: 20_000,
    retry: 1,
  });

  const posQuery = useQuery({
    queryKey: ["atlas", "midnight-position", marketId.toLowerCase(), account?.toLowerCase()],
    enabled: Boolean(account),
    staleTime: 15_000,
    queryFn: () => morphoMidnightAdapter.fetchUserPosition(marketId, account!),
  });

  const actionKeyQuery = useQuery({
    queryKey: ["atlas", "midnight-action-configured"],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetch("/api/midnight/action");
      if (!res.ok) return { configured: false };
      return (await res.json()) as { configured: boolean };
    },
  });

  const d = detailQuery.data;
  const maturityTs = d?.maturity ?? vault.maturity ?? null;
  const maturityLabel = maturityTs
    ? new Date(maturityTs * 1000).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
    : "Unavailable";
  const fixedApy = d?.bestFixedApy ?? vault.metrics.net_apy ?? vault.metrics.native_apy ?? null;
  const parsedAmount = parseAmountInput(amountInput, loanDecimals);
  const validAmount = parsedAmount.ok ? parsedAmount.value : null;

  const handleMidnightOrderRequest = async (side: "lend" | "exit") => {
    if (!account || !validAmount) return;
    setActionError(null);
    setActionStatus("Requesting fixed-rate order calldata from Morpho Midnight Action API…");
    try {
      const res = await fetch("/api/midnight/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chainId: vault.chain_id,
          marketId,
          account,
          side,
          amount: validAmount.toString(),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setActionError(body.message ?? `Midnight Action API returned ${res.status}`);
        setActionStatus(null);
        return;
      }
      setActionStatus("Calldata generated. Ready for wallet simulation and signature.");
    } catch {
      setActionError("Could not reach Midnight Action API proxy.");
      setActionStatus(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm font-medium text-secondary">
          <Link href="/" className="hover:text-primary">
            ← Vaults & Markets
          </Link>
          <span>/</span>
          <span className="truncate font-semibold text-primary">{vault.name ?? "Morpho Midnight Market"}</span>
        </nav>

        <div className="rounded-lg border border-border bg-surface p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <TokenIcon symbol={loanSymbol} className="h-10 w-10" />
            <h1 className="text-2xl font-semibold tracking-tight text-primary">
              {vault.name ?? `Midnight ${loanSymbol} Fixed Market`}
            </h1>
            <PoolVersionBadge version="midnight" />
            <span className="rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 text-xs font-medium text-primary">
              {chainDisplayName(vault.chain_id)}
            </span>
          </div>

          <p className="text-sm text-secondary">
            Morpho Midnight isolated fixed-rate, fixed-maturity market. Positions are zero-coupon credit units redeemable 1:1
            for {loanSymbol} at maturity ({maturityLabel} UTC), not variable-rate ERC-4626 vault shares.
          </p>

          <dl className="grid gap-4 border-t border-border-subtle pt-4 sm:grid-cols-4 text-sm">
            <div>
              <dt className="text-xs text-secondary">Best Implied Fixed APR</dt>
              <dd className="mt-1 text-lg font-semibold text-primary tabular-nums">{formatApy(fixedApy)}</dd>
            </div>
            <div>
              <dt className="text-xs text-secondary">Maturity (UTC)</dt>
              <dd className="mt-1 text-lg font-semibold text-primary tabular-nums">
                {maturityLabel}
                {d && <span className="ml-1.5 text-xs font-normal text-secondary">({d.daysToMaturity}d)</span>}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-secondary">Total Credit Units</dt>
              <dd className="mt-1 text-lg font-semibold text-primary tabular-nums">
                {d ? formatTokenAmount(d.totalUnits, loanDecimals, loanSymbol) : formatUsdOrUnavailable(vault.metrics.tvl_usd)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-secondary">Orderbook Depth</dt>
              <dd className="mt-1 text-lg font-semibold text-primary tabular-nums">
                {d
                  ? formatTokenAmount(d.lendDepth + d.borrowDepth, loanDecimals, loanSymbol)
                  : formatUsdOrUnavailable(vault.metrics.liquidity_usd)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Right Action Rail */}
        <aside aria-label="Midnight fixed-rate actions" className="space-y-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1">
          <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-indigo-950 space-y-1.5">
            <p className="text-sm font-semibold">Fixed-Rate · Fixed-Term Mechanics</p>
            <p className="text-xs leading-relaxed">
              Rates lock at settlement against resting orderbook offers. Early exit before {maturityLabel} requires selling
              credit units into active orderbook bids.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h2 className="text-base font-semibold text-primary">Fixed-Rate Position & Execution</h2>

            {account && posQuery.data && (
              <div className="rounded-md border border-border-subtle bg-surface-muted p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-secondary">Your Credit Units (due at maturity)</span>
                  <span className="font-mono font-medium text-primary">
                    {formatTokenAmount(posQuery.data.creditUnits, loanDecimals, loanSymbol, { compact: false })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">Your Debt Units</span>
                  <span className="font-mono text-primary">
                    {formatTokenAmount(posQuery.data.debtUnits, loanDecimals, loanSymbol, { compact: false })}
                  </span>
                </div>
              </div>
            )}

            {!wallet.authenticated || !account ? (
              <button
                type="button"
                onClick={() => wallet.login()}
                className="w-full rounded-md bg-brand-black py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover cursor-pointer"
              >
                Connect wallet
              </button>
            ) : actionKeyQuery.data?.configured ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs text-secondary">Amount ({loanSymbol})</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder={`0.00 ${loanSymbol}`}
                    className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-primary tabular-nums outline-none focus:border-accent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!validAmount}
                    onClick={() => void handleMidnightOrderRequest("lend")}
                    className="rounded-md bg-brand-black py-2 text-xs font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                  >
                    Lock Fixed Rate
                  </button>
                  <button
                    type="button"
                    disabled={!validAmount}
                    onClick={() => void handleMidnightOrderRequest("exit")}
                    className="rounded-md border border-border bg-surface py-2 text-xs font-medium text-primary hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                  >
                    Early Exit
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-border bg-surface-muted p-3 text-xs text-secondary space-y-2">
                <p className="font-medium text-primary">Direct Orderbook Calldata Requires Morpho API Key</p>
                <p>
                  Morpho&apos;s Midnight Action API (`private.api.morpho.org`) requires `MORPHO_API_KEY` on the server to
                  build direct orderbook-take calldata.
                </p>
                <p>
                  <strong>Permissionless alternative:</strong> Filter Markets by <strong>V2</strong> /{" "}
                  <strong>Midnight</strong> to deposit 1-click from Tezos X into a curated <strong>Vault V2</strong> that
                  allocates to Midnight via `MidnightAdapter` (no API key needed).
                </p>
              </div>
            )}

            {actionStatus && <p className="text-xs text-primary">{actionStatus}</p>}
            {actionError && (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                {actionError}
              </p>
            )}
          </div>
        </aside>

        {/* Left Details */}
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <DetailSection
            id="orderbook"
            title="Live Fixed-Rate Orderbook"
            description="Resting maker levels from Morpho Midnight `/v0/midnight/books`. Price is present WAD cost per 1 unit at maturity."
          >
            {detailQuery.isLoading ? (
              <p className="text-sm text-secondary">Loading Midnight orderbook…</p>
            ) : !d || (d.asks.length === 0 && d.bids.length === 0) ? (
              <p className="text-sm text-secondary">No resting orderbook levels at this moment.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary">
                    Asks (Take to Lock Fixed Yield)
                  </h3>
                  {d.asks.length === 0 ? (
                    <p className="text-xs text-secondary">No active asks.</p>
                  ) : (
                    <ul className="divide-y divide-border-subtle text-xs">
                      {d.asks.map((lvl) => (
                        <li key={`ask-${lvl.tick}`} className="flex justify-between py-1.5 tabular-nums">
                          <span className="font-semibold text-primary">{formatApy(lvl.impliedFixedApy)} Fixed</span>
                          <span className="text-secondary">
                            {formatTokenAmount(lvl.assets, loanDecimals, loanSymbol)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary">
                    Bids (Sell Units for Early Exit)
                  </h3>
                  {d.bids.length === 0 ? (
                    <p className="text-xs text-secondary">No active bids.</p>
                  ) : (
                    <ul className="divide-y divide-border-subtle text-xs">
                      {d.bids.map((lvl) => (
                        <li key={`bid-${lvl.tick}`} className="flex justify-between py-1.5 tabular-nums">
                          <span className="font-semibold text-primary">{formatApy(lvl.impliedFixedApy)} Implied</span>
                          <span className="text-secondary">
                            {formatTokenAmount(lvl.assets, loanDecimals, loanSymbol)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </DetailSection>

          <DetailSection
            id="collaterals"
            title="Immutable Market Parameters & Collaterals"
            description="Every Midnight market is isolated by its loan token, fixed maturity, and accepted collateral set."
          >
            <div className="space-y-4 text-sm">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-secondary">Market ID (bytes32)</dt>
                  <dd className="mt-1 break-all font-mono text-xs text-primary">{marketId}</dd>
                </div>
                <div>
                  <dt className="text-xs text-secondary">Midnight Core Contract</dt>
                  <dd className="mt-1">
                    {d?.midnightContract ? (
                      <AddressLink address={d.midnightContract} chainId={vault.chain_id} label="Midnight" />
                    ) : (
                      "Unavailable"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-secondary">Enter Gate</dt>
                  <dd className="mt-1 text-primary">{d?.isPermissionless !== false ? "None (Permissionless)" : "Restricted Gate"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-secondary">Settlement Fee</dt>
                  <dd className="mt-1 tabular-nums text-primary">
                    {d?.settlementFeeRatio !== null && d?.settlementFeeRatio !== undefined
                      ? `${(d.settlementFeeRatio * 100).toFixed(3)}%`
                      : "0%"}
                  </dd>
                </div>
              </dl>

              {(vault.collaterals ?? []).length > 0 && (
                <div className="overflow-x-auto pt-2">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-border text-xs text-secondary">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Collateral</th>
                        <th className="py-2 px-4 font-medium text-right">LLTV</th>
                        <th className="py-2 pl-4 font-medium">Oracle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {(vault.collaterals ?? []).map((c) => (
                        <tr key={c.token}>
                          <td className="py-2 pr-4 font-medium text-primary">
                            {c.symbol ?? <AddressLink address={c.token} chainId={vault.chain_id} label="Collateral" />}
                          </td>
                          <td className="py-2 px-4 text-right tabular-nums text-primary">
                            {c.lltv_ratio != null ? `${(c.lltv_ratio * 100).toFixed(1)}%` : "Unavailable"}
                          </td>
                          <td className="py-2 pl-4">
                            {c.oracle ? <AddressLink address={c.oracle} chainId={vault.chain_id} label="Oracle" /> : "Unavailable"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </DetailSection>

          <DetailSection id="rewards" title="Merkl v4 Rewards">
            <MerklRewardsPanel filterChainId={vault.chain_id} />
          </DetailSection>
        </div>
      </div>
    </div>
  );
}
