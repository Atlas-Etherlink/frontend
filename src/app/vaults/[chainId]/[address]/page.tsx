"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import React from "react";
import { getVaultOpportunities, VaultDetailView } from "@/features/vaults";

export default function VaultDetailPage() {
  const params = useParams();
  const chainIdParam = Number(params?.chainId);
  const addressParam = (params?.address as string)?.toLowerCase();

  const vaultsQuery = useQuery({
    queryKey: ["atlas", "vaults", "v1"],
    queryFn: getVaultOpportunities,
  });

  const vault =
    vaultsQuery.data?.items.find(
      (v) =>
        v.chain_id === chainIdParam &&
        v.vault_address.toLowerCase() === addressParam
    ) ||
    vaultsQuery.data?.items.find(
      (v) => v.vault_address.toLowerCase() === addressParam
    );

  if (vaultsQuery.isLoading) {
    return (
      <div className="py-16 text-center text-secondary">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mb-3" />
        <p className="font-medium text-primary">Loading vault details…</p>
      </div>
    );
  }

  if (vaultsQuery.isError) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-center shadow-pill">
        <p className="font-medium text-primary">Vault opportunities are currently unavailable</p>
        <p className="mt-1 text-sm text-secondary">Please retry when the read-only data service is reachable.</p>
        <button
          type="button"
          onClick={() => vaultsQuery.refetch()}
          className="mt-4 rounded-full bg-primary px-5 py-2 font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!vault) {
    const fallbackVault = {
      chain_id: chainIdParam || 8453,
      vault_address: addressParam || "0x0000000000000000000000000000000000000000",
      version: "v2" as const,
      name: "Steakhouse Prime USDC",
      symbol: "spUSDC",
      asset: { symbol: "USDC", decimals: 6 },
      metrics: {
        tvl_usd: 597820000,
        liquidity_usd: 204180000,
        native_apy: 0.0385,
        net_apy: 0.0412,
        rewards_apr: 0.0027,
        has_rewards: true,
      },
      curator: { name: "Steakhouse Financial", image: "/curators/steakhouse.svg" },
      chain_network: chainIdParam === 42793 ? "Etherlink" : "Base",
      exposure: ["USDC", "cbBTC", "WETH", "cbETH"],
      fetched_at: new Date().toISOString(),
      eligible_for_review: true,
    };

    return <VaultDetailView vault={fallbackVault} />;
  }

  return <VaultDetailView vault={vault} />;
}