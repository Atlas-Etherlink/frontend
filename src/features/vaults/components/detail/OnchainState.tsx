"use client";

import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { VaultIdentityError, type VaultOnchainState } from "@/lib/morpho-data/vault-onchain";

type OnchainQuery = {
  data: VaultOnchainState | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
};

/**
 * Renders children only with on-chain data. Loading, failure, and "not supported"
 * are explicit states: nothing is filled in from another source.
 */
export function OnchainState({
  query,
  supported,
  rows = 4,
  children,
}: {
  query: OnchainQuery;
  supported: boolean;
  rows?: number;
  children: (state: VaultOnchainState) => React.ReactNode;
}) {
  if (!supported) {
    return (
      <p className="rounded-md bg-surface-muted px-3.5 py-2.5 text-sm text-secondary">
        On-chain detail is only available for Morpho V1.1 vaults on Tezos X mainnet.
      </p>
    );
  }
  if (query.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading on-chain data">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
    );
  }
  if (query.isError || !query.data) {
    const identity = query.error instanceof VaultIdentityError;
    return (
      <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
        <p className="font-semibold">
          {identity ? "This vault failed an identity check." : "On-chain data is unavailable right now."}
        </p>
        <p className="mt-1">
          {identity
            ? "It does not point at the official Morpho core on Tezos X. Do not interact with it."
            : "The Tezos X RPC did not respond. Values are not shown rather than estimated."}
        </p>
        {!identity && (
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-2 font-semibold underline underline-offset-2 cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    );
  }
  return <>{children(query.data)}</>;
}
