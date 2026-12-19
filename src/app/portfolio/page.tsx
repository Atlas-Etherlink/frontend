"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import React from "react";
import { getAddress } from "viem";
import { TestnetPanel } from "@/components/network/TestnetPanel";
import { AddressLink } from "@/components/ui/AddressLink";
import { Skeleton } from "@/components/ui/Skeleton";
import { TokenIcon } from "@/components/ui/TokenIcon";
import {
  getCrossChainOpportunities,
  getVaultOpportunities,
  MerklRewardsPanel,
  PoolVersionBadge,
  RiskTierBadge,
  type VaultOpportunity,
} from "@/features/vaults";
import { useTxWallet } from "@/features/vaults/hooks/useTxWallet";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { chainDisplayName } from "@/lib/chain-config/chains";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import { morphoV2Adapter } from "@/lib/protocol-adapters";
import { shortAddress } from "@/lib/utils/formatters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { readWithdrawContext, withdrawableNow, type WithdrawContext } from "@/lib/vault-actions";
import { useNetwork } from "@/store/network";

interface PortfolioPosition {
  vault: VaultOpportunity;
  context: WithdrawContext;
}

export default function PortfolioPage() {
  const { network } = useNetwork();
  const wallet = useTxWallet();
  const { account } = wallet;

  const vaultsQuery = useQuery({
    queryKey: ["atlas", "vaults", "v1"],
    queryFn: getVaultOpportunities,
    enabled: network.hasApprovedVaults,
  });

  const crossChainQuery = useQuery({
    queryKey: ["atlas", "opportunities", "v1"],
    queryFn: async () => (await getCrossChainOpportunities()) ?? { schema: "atlas.opportunities.v1" as const, items: [], policy_notice: "" },
    enabled: network.hasApprovedVaults && Boolean(account),
  });

  const mainnetVaults = (vaultsQuery.data?.items ?? []).filter(
    (v) => v.chain_id === ETHERLINK_CHAIN_ID,
  );
  const vaultKeys = mainnetVaults.map((v) => v.vault_address.toLowerCase()).join(",");

  const positionsQuery = useQuery({
    queryKey: ["atlas", "portfolio-positions", "v1", ETHERLINK_CHAIN_ID, account?.toLowerCase(), vaultKeys],
    enabled: network.hasApprovedVaults && Boolean(account) && mainnetVaults.length > 0,
    staleTime: 15_000,
    retry: 1,
    queryFn: async (): Promise<PortfolioPosition[]> => {
      const client = getMainnetClient();
      const results = await Promise.all(
        mainnetVaults.map(async (vault) => {
          const context = await readWithdrawContext(client, {
            vault: getAddress(vault.vault_address),
            account: account!,
            registryAsset: vault.asset?.address ?? null,
          });
          return { vault, context };
        }),
      );
      return results.filter((entry) => entry.context.shareBalance > 0n);
    },
  });

  const externalV2Vaults = (crossChainQuery.data?.items ?? []).filter((v) => v.version === "v2").slice(0, 25);
  const externalV2Keys = externalV2Vaults.map((v) => `${v.chain_id}:${v.vault_address.toLowerCase()}`).join(",");

  const externalPositionsQuery = useQuery({
    queryKey: ["atlas", "portfolio-v2-positions", "v1", account?.toLowerCase(), externalV2Keys],
    enabled: network.hasApprovedVaults && Boolean(account) && externalV2Vaults.length > 0,
    staleTime: 20_000,
    retry: 0,
    queryFn: async (): Promise<PortfolioPosition[]> => {
      const settled = await Promise.allSettled(
        externalV2Vaults.map(async (vault): Promise<PortfolioPosition> => {
          const context = await morphoV2Adapter.readWithdrawContext(
            vault.chain_id,
            getAddress(vault.vault_address),
            account!,
            vault.asset?.address ?? null,
          );
          return { vault, context };
        }),
      );
      const active: PortfolioPosition[] = [];
      for (const r of settled) {
        if (r.status === "fulfilled" && r.value.context.shareBalance > 0n) {
          active.push(r.value);
        }
      }
      return active;
    },
  });

  const positions = [...(positionsQuery.data ?? []), ...(externalPositionsQuery.data ?? [])];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            Portfolio
          </h1>
          <p className="mt-1 text-sm text-secondary">
            On-chain vault balances for your connected wallet on Tezos X. USD totals and historical earnings are unavailable until price and event indexing are verified.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center self-start rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted sm:self-auto"
        >
          Browse markets
        </Link>
      </header>

      {!network.hasApprovedVaults ? (
        <TestnetPanel network={network} />
      ) : !wallet.ready ? (
        <div className="rounded-lg border border-border bg-surface p-6 text-sm text-secondary">
          Loading wallet…
        </div>
      ) : !wallet.authenticated || !account ? (
        <section className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-primary">
            Connect a wallet to view positions
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Atlas reads ERC-4626 shares directly from your wallet address on Tezos X. No custodial balance is stored.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => wallet.login()}
              className="inline-flex h-9 items-center justify-center rounded-md bg-brand-black px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            >
              Connect wallet
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-primary transition-colors duration-150 hover:bg-surface-muted"
            >
              View approved vaults
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-secondary">Wallet</span>
              <AddressLink address={account} chainId={ETHERLINK_CHAIN_ID} label="Connected wallet" />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-secondary">
              <span>
                Total USD value: <strong className="font-medium text-primary">Unavailable</strong>
              </span>
              <span>
                Claimable rewards: <strong className="font-medium text-primary">Unavailable</strong>
              </span>
            </div>
          </div>

          {vaultsQuery.isLoading || positionsQuery.isLoading ? (
            <div className="space-y-3 rounded-lg border border-border bg-surface p-5" aria-busy="true" aria-label="Loading portfolio positions">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : vaultsQuery.isError || positionsQuery.isError ? (
            <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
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
          ) : positions.length === 0 ? (
            <section className="rounded-lg border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-primary">
                No active positions in approved Tezos X vaults.
              </h2>
              <p className="mt-1 text-sm text-secondary">
                When you deposit into an approved vault, your shares and withdrawable balance will appear here.
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-brand-black px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover"
              >
                Explore markets
              </Link>
            </section>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border bg-surface">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <caption className="sr-only">Connected wallet vault positions</caption>
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Vault</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right">Position</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right">Withdrawable now</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right">Shares</th>
                    <th scope="col" className="px-4 py-3 font-medium">Risk</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map(({ vault, context }) => {
                    const name = vault.name ?? vault.symbol ?? shortAddress(vault.vault_address);
                    const href = `/vaults/${vault.chain_id}/${vault.vault_address}`;
                    const available = withdrawableNow(context);
                    return (
                      <tr key={vault.vault_address} className="border-b border-border-subtle last:border-b-0">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <TokenIcon symbol={context.assetSymbol} vaultName={name} />
                            <Link
                              href={href}
                              className="font-semibold text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                              {name}
                            </Link>
                            <PoolVersionBadge version={vault.version} />
                            {vault.chain_id !== ETHERLINK_CHAIN_ID && (
                              <span className="rounded-md border border-border-subtle bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-secondary">
                                {chainDisplayName(vault.chain_id)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-primary tabular-nums">
                          {formatTokenAmount(context.positionAssets, context.assetDecimals, context.assetSymbol, { compact: false })}
                        </td>
                        <td className="px-4 py-3.5 text-right text-secondary tabular-nums">
                          {formatTokenAmount(available, context.assetDecimals, context.assetSymbol, { compact: false })}
                        </td>
                        <td className="px-4 py-3.5 text-right text-secondary tabular-nums">
                          {formatTokenAmount(context.shareBalance, context.shareDecimals, null)}
                        </td>
                        <td className="px-4 py-3.5">
                          <RiskTierBadge tier={vault.risk_tier} />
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
                  })}
                </tbody>
              </table>
            </div>
          )}

          <section aria-labelledby="portfolio-rewards-heading" className="rounded-lg border border-border bg-surface p-5 space-y-3">
            <div>
              <h2 id="portfolio-rewards-heading" className="text-base font-semibold text-primary">
                Merkl v4 Rewards (Tezos X, Base & Ethereum)
              </h2>
              <p className="mt-0.5 text-xs text-secondary">
                Verified onchain against the canonical Merkl Distributor before every claim signature.
              </p>
            </div>
            <MerklRewardsPanel />
          </section>
        </div>
      )}
    </div>
  );
}
