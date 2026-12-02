"use client";

import React from "react";
import { explorerTxUrl } from "@/lib/chain-config/explorer";
import type { TxProgress } from "@/lib/vault-actions";

export const primaryButton =
  "w-full min-h-10 rounded-md bg-brand-black px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer";

export function progressLabel(progress: TxProgress): string {
  if (progress.phase === "simulating") return "Checking the transaction…";
  const signing = progress.phase === "signing";
  switch (progress.step) {
    case "approve":
      return signing ? "Confirm the approval in your wallet…" : "Approving…";
    case "deposit":
      return signing ? "Confirm the deposit in your wallet…" : "Depositing…";
    case "withdraw":
    case "redeem":
      return signing ? "Confirm the withdrawal in your wallet…" : "Withdrawing…";
  }
}

export function TxLink({ chainId, hash, label = "View transaction" }: { chainId: number; hash: string; label?: string }) {
  const url = explorerTxUrl(chainId, hash);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
      {label}
    </a>
  );
}

interface GateFlow {
  ready: boolean;
  authenticated: boolean;
  account: string | undefined;
  login: () => void;
  wrongNetwork: boolean;
  switchNetwork: () => Promise<void>;
}

/** Renders the wallet prerequisite (loading, connect, switch network), or null when the form can show. */
export function WalletGate({ flow, action }: { flow: GateFlow; action: string }): React.ReactElement | null {
  if (!flow.ready) return <p className="text-sm text-secondary">Loading wallet…</p>;
  if (!flow.authenticated || !flow.account) {
    return (
      <button type="button" onClick={() => flow.login()} className={primaryButton}>
        Connect wallet to {action}
      </button>
    );
  }
  if (flow.wrongNetwork) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-secondary">Your wallet is on another network. Atlas runs on Tezos X mainnet.</p>
        <button type="button" onClick={() => void flow.switchNetwork()} className={primaryButton}>
          Switch to Tezos X mainnet
        </button>
      </div>
    );
  }
  return null;
}

/** Context read failure. An asset mismatch blocks the action; anything else can be retried. */
export function ContextError({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  const mismatch = error?.name === "AssetMismatchError";
  return (
    <div role="alert" className="space-y-3 text-sm text-secondary">
      <p>
        {mismatch
          ? "This vault's on-chain asset doesn't match the Atlas registry. Transactions are blocked for safety."
          : "Couldn't read your position from Tezos X. Nothing was sent."}
      </p>
      {!mismatch && (
        <button type="button" onClick={onRetry} className="font-semibold text-primary underline">
          Retry
        </button>
      )}
    </div>
  );
}
