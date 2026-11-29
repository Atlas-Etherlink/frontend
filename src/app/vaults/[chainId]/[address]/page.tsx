"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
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
    // Only approved, verified vaults have detail pages; never render placeholder data.
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-center shadow-pill">
        <h1 className="font-medium text-primary">Vault not found</h1>
        <p className="mt-1 text-sm text-secondary">
          This address is not an approved Atlas vault on this network.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-full bg-primary px-5 py-2 font-semibold text-white transition-opacity hover:opacity-90"
        >
          Back to vaults
        </Link>
      </div>
    );
  }

  return <VaultDetailView vault={vault} />;
}