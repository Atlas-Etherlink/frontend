"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { chainDisplayName, MERKL_DISTRIBUTOR_ADDRESS } from "@/lib/chain-config/chains";
import { explorerTxUrl } from "@/lib/chain-config/explorer";
import { getPublicClientForChain } from "@/lib/chain-config/public-client";
import { executeMerklClaim, fetchAllUserMerklRewards, type UserMerklReward } from "@/lib/rewards";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { classifyTxError } from "@/lib/vault-actions/errors";
import { useTxWallet } from "../../hooks/useTxWallet";

export function MerklRewardsPanel({ filterChainId }: { filterChainId?: number | undefined }) {
  const wallet = useTxWallet();
  const queryClient = useQueryClient();
  const account = wallet.account;
  const [claimingChain, setClaimingChain] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<{ chainId: number; hash: string } | null>(null);

  const chainIds = filterChainId ? [filterChainId] : [42793, 8453, 1];

  const rewardsQuery = useQuery({
    queryKey: ["atlas", "merkl-rewards", "v4", account?.toLowerCase(), chainIds.join(",")],
    enabled: Boolean(account),
    staleTime: 30_000,
    queryFn: () => fetchAllUserMerklRewards(account!, chainIds),
  });

  if (!wallet.authenticated || !account) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4 text-sm text-secondary">
        Connect your wallet to check Merkl claimable and pending rewards across Tezos X, Base, and Ethereum.
      </div>
    );
  }

  const items = rewardsQuery.data ?? [];
  const byChain = new Map<number, UserMerklReward[]>();
  for (const r of items) {
    const arr = byChain.get(r.chainId) ?? [];
    arr.push(r);
    byChain.set(r.chainId, arr);
  }

  const handleClaimChain = async (chainId: number, chainRewards: UserMerklReward[]) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setLastTx(null);
    setClaimingChain(chainId);
    try {
      if (wallet.walletChainId !== chainId) {
        setStatusMessage(`Switching wallet to ${chainDisplayName(chainId)}…`);
        await wallet.switchNetwork(chainId);
      }
      const walletClient = await wallet.getWalletClient(chainId);
      const publicClient = getPublicClientForChain(chainId);
      const result = await executeMerklClaim({
        publicClient,
        walletClient,
        chainId,
        rewards: chainRewards,
        onProgress: (p) => {
          if (p.phase === "simulating") setStatusMessage("Verifying Distributor bytecode & simulating claim…");
          if (p.phase === "signing") setStatusMessage("Confirm claim in your wallet…");
          if (p.phase === "pending") setStatusMessage("Waiting for on-chain confirmation…");
        },
      });
      setLastTx({ chainId, hash: result.hash });
      setStatusMessage(`Claimed ${result.claimedCount} reward token${result.claimedCount === 1 ? "" : "s"} on ${chainDisplayName(chainId)}.`);
      await queryClient.invalidateQueries({ queryKey: ["atlas", "merkl-rewards"] });
    } catch (err) {
      setErrorMessage(classifyTxError(err).message);
      setStatusMessage(null);
    } finally {
      setClaimingChain(null);
    }
  };

  return (
    <div className="space-y-3">
      {rewardsQuery.isLoading ? (
        <p className="text-sm text-secondary">Checking Merkl v4 rewards…</p>
      ) : rewardsQuery.isError ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Merkl rewards data is temporarily unavailable.{" "}
          <button type="button" onClick={() => void rewardsQuery.refetch()} className="font-semibold underline cursor-pointer">
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-secondary">
          No pending or claimable Merkl rewards found for this wallet{filterChainId ? ` on ${chainDisplayName(filterChainId)}` : " across Tezos X, Base, and Ethereum"}.
        </p>
      ) : (
        Array.from(byChain.entries()).map(([chainId, chainRewards]) => {
          const claimableHere = chainRewards.filter((r) => r.canClaimOnchain);
          const isBusy = claimingChain === chainId;
          return (
            <div key={chainId} className="rounded-lg border border-border bg-surface p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-primary">{chainDisplayName(chainId)} Merkl Rewards</p>
                  <p className="text-xs text-secondary font-mono">Distributor: {MERKL_DISTRIBUTOR_ADDRESS.slice(0, 8)}…{MERKL_DISTRIBUTOR_ADDRESS.slice(-6)}</p>
                </div>
                {claimableHere.length > 0 && (
                  <button
                    type="button"
                    disabled={claimingChain !== null}
                    onClick={() => void handleClaimChain(chainId, claimableHere)}
                    className="rounded-md bg-brand-black px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                  >
                    {isBusy ? "Claiming…" : wallet.walletChainId !== chainId ? `Switch to ${chainDisplayName(chainId)} & Claim` : `Claim (${claimableHere.length})`}
                  </button>
                )}
              </div>

              <ul className="divide-y divide-border-subtle text-sm">
                {chainRewards.map((r) => (
                  <li key={`${r.chainId}:${r.tokenAddress}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="font-medium text-primary">{r.tokenSymbol}</span>
                    <div className="text-right text-xs tabular-nums">
                      {r.claimableAmount > 0n && (
                        <span className="font-semibold text-primary">
                          Claimable: {formatTokenAmount(r.claimableAmount, r.tokenDecimals, r.tokenSymbol, { compact: false })}
                        </span>
                      )}
                      {r.pendingAmount > 0n && (
                        <span className="ml-2 text-secondary">
                          Pending Merkle root: {formatTokenAmount(r.pendingAmount, r.tokenDecimals, r.tokenSymbol, { compact: false })}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}

      {statusMessage && (
        <p className="rounded-md border border-border bg-surface-muted px-3 py-2 text-xs text-primary">
          {statusMessage}{" "}
          {lastTx && explorerTxUrl(lastTx.chainId, lastTx.hash) && (
            <a
              href={explorerTxUrl(lastTx.chainId, lastTx.hash)!}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              View receipt
            </a>
          )}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
