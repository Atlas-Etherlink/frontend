"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import React from "react";
import {
  getCrossChainOpportunities,
  getCrossChainOpportunityById,
  getVaultOpportunities,
  MidnightDetailView,
  MorphoV2DetailView,
  VaultDetailView,
} from "@/features/vaults";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { resolveProtocolAdapterKind } from "@/lib/protocol-adapters";

export default function VaultDetailPage() {
  const params = useParams();
  const chainIdParam = Number(params?.chainId);
  const addressParam = (params?.address as string)?.toLowerCase();
  const isTezosX = chainIdParam === ETHERLINK_CHAIN_ID;

  // Tezos X (42793) strictly uses the approved, block-verified registry (`/v1/vaults`).
  const vaultsQuery = useQuery({
    queryKey: ["atlas", "vaults", "v1"],
    queryFn: getVaultOpportunities,
    enabled: isTezosX,
  });

  // External chains (Base 8453, Ethereum 1) use the separated cross-chain opportunity catalog (`/v1/opportunities`).
  const externalQuery = useQuery({
    queryKey: ["atlas", "opportunity-detail", "v1", chainIdParam, addressParam],
    enabled: !isTezosX && Number.isInteger(chainIdParam) && chainIdParam > 0 && Boolean(addressParam),
    queryFn: async () => {
      const single = await getCrossChainOpportunityById(chainIdParam, addressParam).catch(() => null);
      if (single) return single;
      const list = await getCrossChainOpportunities();
      return (
        list?.items.find((v) => v.chain_id === chainIdParam && v.vault_address.toLowerCase() === addressParam) ?? null
      );
    },
  });

  const isLoading = isTezosX ? vaultsQuery.isLoading : externalQuery.isLoading;
  const isError = isTezosX ? vaultsQuery.isError : externalQuery.isError;
  const refetch = isTezosX ? vaultsQuery.refetch : externalQuery.refetch;

  const vault = isTezosX
    ? vaultsQuery.data?.items.find(
        (v) => v.chain_id === chainIdParam && v.vault_address.toLowerCase() === addressParam,
      )
    : (externalQuery.data ?? undefined);

  if (isLoading) {
    return (
      <div className="py-16 text-center text-secondary">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mb-3" />
        <p className="font-medium text-primary">Loading vault details…</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-border bg-surface p-6 text-center">
        <p className="font-medium text-primary">Vault opportunities are currently unavailable</p>
        <p className="mt-1 text-sm text-secondary">Please retry when the read-only data service is reachable.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-4 rounded-md bg-brand-black px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!vault) {
    return (
      <div className="rounded-lg border border-border bg-surface p-6 text-center">
        <h1 className="font-medium text-primary">Vault not found</h1>
        <p className="mt-1 text-sm text-secondary">
          This address is not an approved Atlas vault on this network.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-md bg-brand-black px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover"
        >
          Back to vaults
        </Link>
      </div>
    );
  }

  const adapterKind = resolveProtocolAdapterKind(vault);
  if (adapterKind === "morpho_midnight") {
    return <MidnightDetailView vault={vault} />;
  }
  if (adapterKind === "morpho_v2") {
    return <MorphoV2DetailView vault={vault} />;
  }
  return <VaultDetailView vault={vault} />;
}
