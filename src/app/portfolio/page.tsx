"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import { formatUnits, getAddress } from "viem";
import { TestnetPanel } from "@/components/network/TestnetPanel";
import { TezosWalletModal } from "@/components/modals/TezosWalletModal";
import { AddressLink } from "@/components/ui/AddressLink";
import { Skeleton } from "@/components/ui/Skeleton";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { computePortfolioSummary, deriveUsdPriceFromCatalog } from "@/features/portfolio/portfolio-math";
import {
  getCrossChainOpportunities,
  getVaultOpportunities,
  MerklRewardsPanel,
  PoolVersionBadge,
  type VaultOpportunity,
} from "@/features/vaults";
import { useTezosWalletTokens } from "@/features/vaults/hooks/useTezosWalletTokens";
import { useTxWallet } from "@/features/vaults/hooks/useTxWallet";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import { morphoMidnightAdapter, morphoV2Adapter } from "@/lib/protocol-adapters";
import { formatApy, formatCurrency, shortAddress } from "@/lib/utils/formatters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { readWithdrawContext, withdrawableNow, type WithdrawContext } from "@/lib/vault-actions";
import { useNetwork } from "@/store/network";
import { useTezosAccount } from "@/store/tezos-account";

interface PortfolioPosition {
  id: string;
  vault: VaultOpportunity;
  positionAssets: bigint;
  withdrawableAssets: bigint;
  decimals: number;
  symbol: string;
  netApy: number | null;
  usdPricePerToken: number | null;
}

type ChainFilter = "" | 42793 | 8453 | 1;

function NetworkBadgeIcon({ chainId }: { chainId: number }) {
  const label = chainId === 42793 ? "Tezos X" : chainDisplayName(chainId);
  const src =
    chainId === 42793
      ? "/tokens/etherlink.svg"
      : chainId === 8453
        ? "/tokens/base.svg"
        : "/tokens/eth.svg";
  return (
    <span title={label} className="inline-flex h-6 w-6 items-center justify-center rounded-md">
      <img
        src={src}
        alt={label}
        className={chainId === 8453 ? "h-4 w-4 rounded-[3px] object-contain" : "h-4.5 w-4.5 object-contain"}
      />
    </span>
  );
}

function toPortfolioPosition(vault: VaultOpportunity, context: WithdrawContext): PortfolioPosition {
  return {
    id: `${vault.chain_id}:${vault.vault_address}:${vault.version}`,
    vault,
    positionAssets: context.positionAssets,
    withdrawableAssets: withdrawableNow(context),
    decimals: context.assetDecimals,
    symbol: context.assetSymbol,
    netApy: vault.metrics.net_apy ?? vault.metrics.native_apy ?? null,
    usdPricePerToken: deriveUsdPriceFromCatalog(
      vault.metrics.tvl_usd,
      vault.metrics.total_assets_tokens,
    ),
  };
}

export default function PortfolioPage() {
  const { network } = useNetwork();
  const wallet = useTxWallet();
  const tezosAccount = useTezosAccount();
  const { account } = wallet;
  const effectiveAccount = account ?? tezosAccount.evmAlias ?? undefined;
  const isViewingTezosAlias = !account && Boolean(tezosAccount.evmAlias);
  const [chainFilter, setChainFilter] = useState<ChainFilter>("");
  const [isTezosModalOpen, setIsTezosModalOpen] = useState(false);

  const vaultsQuery = useQuery({
    queryKey: ["atlas", "vaults", "v1"],
    queryFn: getVaultOpportunities,
    enabled: network.hasApprovedVaults,
  });

  const crossChainQuery = useQuery({
    queryKey: ["atlas", "opportunities", "v1"],
    queryFn: async () =>
      (await getCrossChainOpportunities()) ?? {
        schema: "atlas.opportunities.v1" as const,
        items: [],
        policy_notice: "",
      },
    enabled: network.hasApprovedVaults && Boolean(effectiveAccount),
  });

  const idleTokensQuery = useTezosWalletTokens(network.hasApprovedVaults ? effectiveAccount : undefined);

  const mainnetVaults = (vaultsQuery.data?.items ?? []).filter((v) => v.chain_id === ETHERLINK_CHAIN_ID);
  const vaultKeys = mainnetVaults.map((v) => v.vault_address.toLowerCase()).join(",");

  const positionsQuery = useQuery({
    queryKey: ["atlas", "portfolio-positions", "v1", ETHERLINK_CHAIN_ID, effectiveAccount?.toLowerCase(), vaultKeys],
    enabled: network.hasApprovedVaults && Boolean(effectiveAccount) && mainnetVaults.length > 0,
    staleTime: 15_000,
    retry: 1,
    queryFn: async (): Promise<PortfolioPosition[]> => {
      const client = getMainnetClient();
      const results = await Promise.all(
        mainnetVaults.map(async (vault) => {
          const context = await readWithdrawContext(client, {
            vault: getAddress(vault.vault_address),
            account: effectiveAccount!,
            registryAsset: vault.asset?.address ?? null,
          });
          return context.shareBalance > 0n ? toPortfolioPosition(vault, context) : null;
        }),
      );
      return results.filter((entry): entry is PortfolioPosition => entry !== null);
    },
  });

  const externalV2Vaults = (crossChainQuery.data?.items ?? []).filter((v) => v.version === "v2").slice(0, 25);
  const externalV2Keys = externalV2Vaults.map((v) => `${v.chain_id}:${v.vault_address.toLowerCase()}`).join(",");

  const externalPositionsQuery = useQuery({
    queryKey: ["atlas", "portfolio-v2-positions", "v1", effectiveAccount?.toLowerCase(), externalV2Keys],
    enabled: network.hasApprovedVaults && Boolean(effectiveAccount) && externalV2Vaults.length > 0,
    staleTime: 20_000,
    retry: 0,
    queryFn: async (): Promise<PortfolioPosition[]> => {
      const settled = await Promise.allSettled(
        externalV2Vaults.map(async (vault) => {
          const context = await morphoV2Adapter.readWithdrawContext(
            vault.chain_id,
            getAddress(vault.vault_address),
            effectiveAccount!,
            vault.asset?.address ?? null,
          );
          return context.shareBalance > 0n ? toPortfolioPosition(vault, context) : null;
        }),
      );
      const active: PortfolioPosition[] = [];
      for (const r of settled) {
        if (r.status === "fulfilled" && r.value) active.push(r.value);
      }
      return active;
    },
  });

  const midnightMarkets = (crossChainQuery.data?.items ?? []).filter((v) => v.version === "midnight").slice(0, 15);
  const midnightKeys = midnightMarkets.map((v) => `${v.chain_id}:${v.vault_address.toLowerCase()}`).join(",");

  const midnightPositionsQuery = useQuery({
    queryKey: ["atlas", "portfolio-midnight-positions", "v1", effectiveAccount?.toLowerCase(), midnightKeys],
    enabled: network.hasApprovedVaults && Boolean(effectiveAccount) && midnightMarkets.length > 0,
    staleTime: 30_000,
    retry: 0,
    queryFn: async (): Promise<PortfolioPosition[]> => {
      const settled = await Promise.allSettled(
        midnightMarkets.map(async (vault) => {
          const marketId = vault.market_id ?? vault.vault_address;
          const pos = await morphoMidnightAdapter.fetchUserPosition(marketId, effectiveAccount!);
          if (!pos || pos.creditUnits <= 0n) return null;
          const decimals = vault.asset?.decimals ?? 6;
          return {
            id: `${vault.chain_id}:${marketId}:midnight`,
            vault,
            positionAssets: pos.creditUnits,
            withdrawableAssets: pos.creditUnits,
            decimals,
            symbol: vault.asset?.symbol ?? "USDC",
            netApy: vault.metrics.net_apy ?? vault.metrics.native_apy ?? null,
            usdPricePerToken: deriveUsdPriceFromCatalog(
              vault.metrics.tvl_usd,
              vault.metrics.total_assets_tokens,
            ),
          } satisfies PortfolioPosition;
        }),
      );
      const active: PortfolioPosition[] = [];
      for (const r of settled) {
        if (r.status === "fulfilled" && r.value) active.push(r.value);
      }
      return active;
    },
  });

  const allPositions = useMemo(
    () => [
      ...(positionsQuery.data ?? []),
      ...(externalPositionsQuery.data ?? []),
      ...(midnightPositionsQuery.data ?? []),
    ],
    [positionsQuery.data, externalPositionsQuery.data, midnightPositionsQuery.data],
  );

  const filteredPositions = useMemo(
    () => (chainFilter === "" ? allPositions : allPositions.filter((p) => p.vault.chain_id === chainFilter)),
    [allPositions, chainFilter],
  );

  const summary = useMemo(
    () =>
      computePortfolioSummary(
        allPositions.map((p) => ({
          amount: Number(formatUnits(p.positionAssets, p.decimals)),
          symbol: p.symbol,
          netApy: p.netApy,
          usdPricePerToken: p.usdPricePerToken,
        })),
      ),
    [allPositions],
  );

  const topEarningEstimate = summary.estEarningsBySymbol[0] ?? null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-primary">
            Portfolio
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Live positions, projected earnings, and claimable rewards across Tezos X, Base, and Ethereum.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex h-9 shrink-0 items-center self-start rounded-lg border border-border bg-surface px-3.5 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted sm:self-auto"
        >
          Browse vaults
        </Link>
      </header>

      {!network.hasApprovedVaults ? (
        <TestnetPanel network={network} />
      ) : !wallet.ready && !effectiveAccount ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-sm text-secondary">
          Loading wallet…
        </div>
      ) : !effectiveAccount ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-primary">
            Connect a wallet to view positions
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Atlas reads vault shares and wallet balances directly on-chain across Tezos X, Base, and Ethereum.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => wallet.login()}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-brand-black px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            >
              Connect wallet
            </button>
            <button
              type="button"
              onClick={() => setIsTezosModalOpen(true)}
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-primary transition-colors duration-150 hover:bg-surface-muted cursor-pointer"
            >
              Track Tezos tz1 (NAC)
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary transition-colors duration-150 hover:bg-surface-muted"
            >
              Explore vaults
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {tezosAccount.tezosAddress && tezosAccount.evmAlias && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-secondary">
                <span className="font-medium text-primary">Tezos tz1 (NAC Alias)</span>
                <span className="font-mono text-primary">
                  {tezosAccount.tezosAddress.slice(0, 7)}…{tezosAccount.tezosAddress.slice(-4)}
                </span>
                <span aria-hidden="true">→</span>
                <AddressLink address={tezosAccount.evmAlias} chainId={ETHERLINK_CHAIN_ID} />
                {isViewingTezosAlias && (
                  <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-secondary">
                    Read-only preview
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsTezosModalOpen(true)}
                className="inline-flex h-8 items-center justify-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted cursor-pointer"
              >
                Manage tz1
              </button>
            </section>
          )}

          {/* KPI Summary Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs font-medium text-secondary">Total Value (USD)</p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-primary tabular-nums">
                {summary.totalUsd !== null ? formatCurrency(summary.totalUsd, 2) : "Unavailable"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs font-medium text-secondary">Weighted Net APY</p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-primary tabular-nums">
                {summary.weightedNetApy !== null ? formatApy(summary.weightedNetApy) : "Unavailable"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs font-medium text-secondary">Est. Earnings (1Y)</p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-primary tabular-nums">
                {summary.estAnnualEarningsUsd !== null
                  ? `+${formatCurrency(summary.estAnnualEarningsUsd, 2)}`
                  : topEarningEstimate
                    ? `+${topEarningEstimate.annual.toFixed(2)} ${topEarningEstimate.symbol}`
                    : "Unavailable"}
              </p>
              {topEarningEstimate && (
                <p className="mt-0.5 text-xs text-secondary tabular-nums">
                  +{topEarningEstimate.monthly.toFixed(2)} {topEarningEstimate.symbol} / mo
                </p>
              )}
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs font-medium text-secondary">Active Positions</p>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-semibold tracking-tight text-primary tabular-nums">
                  {allPositions.length}
                </p>
                <AddressLink address={effectiveAccount} chainId={ETHERLINK_CHAIN_ID} label="Wallet" />
              </div>
            </div>
          </div>

          {/* Idle Tezos X Wallet Strip */}
          {idleTokensQuery.data && idleTokensQuery.data.length > 0 && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <span className="text-xs font-medium text-secondary">Tezos X Wallet</span>
              <div className="flex flex-wrap items-center gap-4">
                {idleTokensQuery.data.map(({ token, balance }) => (
                  <div key={token.symbol} className="inline-flex items-center gap-1.5 text-xs">
                    <TokenIcon symbol={token.symbol} className="h-4 w-4" />
                    <span className="font-medium text-primary tabular-nums">
                      {formatTokenAmount(balance, token.decimals, token.symbol)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Multi-Chain Positions Table */}
          {vaultsQuery.isLoading || positionsQuery.isLoading ? (
            <div
              className="space-y-3 rounded-xl border border-border bg-surface p-5"
              aria-busy="true"
              aria-label="Loading portfolio positions"
            >
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : vaultsQuery.isError || positionsQuery.isError ? (
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Portfolio positions are unavailable right now.</p>
              <p className="mt-1">
                Could not read your balances from Tezos X. Values are not estimated when data is unavailable.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (vaultsQuery.isError) void vaultsQuery.refetch();
                  else void positionsQuery.refetch();
                }}
                className="mt-2 font-semibold underline underline-offset-2 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : allPositions.length === 0 ? (
            <section className="rounded-xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-primary">
                No active positions across Tezos X, Base, or Ethereum.
              </h2>
              <p className="mt-1 text-sm text-secondary">
                When you deposit into a vault, your position, withdrawable liquidity, and projected earnings appear here.
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-brand-black px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover"
              >
                Explore vaults
              </Link>
            </section>
          ) : (
            <section className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3">
                <h2 className="text-sm font-semibold text-primary">Positions</h2>
                <div role="group" aria-label="Filter positions by network" className="inline-flex items-center rounded-md border border-border bg-surface-muted/60 p-0.5">
                  {(
                    [
                      ["", "All"],
                      [42793, "Tezos X"],
                      [8453, "Base"],
                      [1, "Ethereum"],
                    ] as const
                  ).map(([val, label]) => {
                    const active = chainFilter === val;
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setChainFilter(val)}
                        className={`h-7 rounded px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                          active
                            ? "bg-surface text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                            : "text-secondary hover:text-primary"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <caption className="sr-only">Connected wallet multi-chain vault positions</caption>
                  <thead className="border-b border-border-subtle text-xs font-medium text-secondary">
                    <tr>
                      <th scope="col" className="w-16 px-4 py-3 text-center font-medium">Network</th>
                      <th scope="col" className="px-4 py-3 font-medium">Vault</th>
                      <th scope="col" className="px-4 py-3 font-medium text-right">Position</th>
                      <th scope="col" className="px-4 py-3 font-medium text-right">Withdrawable</th>
                      <th scope="col" className="px-4 py-3 font-medium text-right">Net APY</th>
                      <th scope="col" className="px-4 py-3 font-medium text-right">Est. 1Y Yield</th>
                      <th scope="col" className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPositions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-sm text-secondary">
                          No positions on this network.
                        </td>
                      </tr>
                    ) : (
                      filteredPositions.map((pos) => {
                        const name = pos.vault.name ?? pos.vault.symbol ?? shortAddress(pos.vault.vault_address);
                        const href = `/vaults/${pos.vault.chain_id}/${pos.vault.vault_address}`;
                        const estYear =
                          pos.netApy !== null
                            ? Number(formatUnits(pos.positionAssets, pos.decimals)) * pos.netApy
                            : null;
                        return (
                          <tr key={pos.id} className="border-b border-border-subtle last:border-b-0">
                            <td className="px-4 py-3.5 text-center">
                              <NetworkBadgeIcon chainId={pos.vault.chain_id} />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <TokenIcon symbol={pos.symbol} vaultName={name} className="h-6 w-6" />
                                <Link
                                  href={href}
                                  className="font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                >
                                  {name}
                                </Link>
                                <PoolVersionBadge version={pos.vault.version} />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right font-medium text-primary tabular-nums whitespace-nowrap">
                              {formatTokenAmount(pos.positionAssets, pos.decimals, pos.symbol, { compact: false })}
                            </td>
                            <td className="px-4 py-3.5 text-right text-secondary tabular-nums whitespace-nowrap">
                              {formatTokenAmount(pos.withdrawableAssets, pos.decimals, pos.symbol, { compact: false })}
                            </td>
                            <td className="px-4 py-3.5 text-right font-medium text-primary tabular-nums whitespace-nowrap">
                              {pos.netApy !== null ? formatApy(pos.netApy) : "—"}
                            </td>
                            <td className="px-4 py-3.5 text-right text-secondary tabular-nums whitespace-nowrap">
                              {estYear !== null && estYear > 0
                                ? `+${estYear.toFixed(2)} ${pos.symbol}`
                                : "—"}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <Link
                                href={href}
                                className="inline-flex items-center rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted"
                              >
                                Manage
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section aria-labelledby="portfolio-rewards-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
            <div>
              <h2 id="portfolio-rewards-heading" className="text-base font-semibold text-primary">
                Merkl v4 Rewards
              </h2>
              <p className="mt-0.5 text-xs text-secondary">
                Claimable incentives across Tezos X, Base, and Ethereum.
              </p>
            </div>
            <MerklRewardsPanel />
          </section>
        </div>
      )}

      <TezosWalletModal isOpen={isTezosModalOpen} onClose={() => setIsTezosModalOpen(false)} />
    </div>
  );
}
