"use client";

import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { formatUnits } from "viem";
import { AddressLink } from "@/components/ui/AddressLink";
import {
  fetchTezosNativeBalanceMutez,
  isTz1NacWritesEnabled,
  NAC_MICHELSON_GATEWAY,
} from "@/lib/tezos";
import { useNetwork } from "@/store/network";
import { disconnectTezosAccount, linkTezosAccount, useTezosAccount } from "@/store/tezos-account";

interface TezosWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TezosWalletModal({ isOpen, onClose }: TezosWalletModalProps) {
  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(<TezosWalletModalBody onClose={onClose} />, document.body);
}

function TezosWalletModalBody({ onClose }: { onClose: () => void }) {
  const { network } = useNetwork();
  const tezosAccount = useTezosAccount();
  const [input, setInput] = useState(tezosAccount.tezosAddress ?? "");
  const [copied, setCopied] = useState(false);

  const nacWritesEnabled = isTz1NacWritesEnabled();

  const nativeBalanceQuery = useQuery({
    queryKey: ["atlas", "tezos-native-balance", network.id, tezosAccount.tezosAddress],
    enabled: Boolean(tezosAccount.tezosAddress),
    staleTime: 15_000,
    retry: 0,
    queryFn: () => fetchTezosNativeBalanceMutez(network.michelsonRpcUrl, tezosAccount.tezosAddress!),
  });

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await linkTezosAccount(input, network);
    } catch {
      // Error message is stored in tezosAccountStore and rendered below.
    }
  };

  const handleCopyAlias = () => {
    if (!tezosAccount.evmAlias) return;
    navigator.clipboard.writeText(tezosAccount.evmAlias);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tezos-nac-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-border bg-surface p-5 text-primary shadow-popover"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="tezos-nac-modal-title" className="text-base font-semibold text-primary">
              Tezos (tz1) Account via NAC
            </h2>
            <p className="mt-1 text-xs text-secondary">
              Network: <span className="font-medium text-primary">{network.label}</span> · Dynamic RPC alias lookup
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tezos wallet modal"
            className="flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-primary cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleResolve} className="mt-4 space-y-3">
          <div>
            <label htmlFor="tezos-tz-input" className="block text-xs font-medium text-secondary">
              Tezos implicit address
            </label>
            <input
              id="tezos-tz-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="tz1..."
              spellCheck={false}
              autoComplete="off"
              className="mt-1.5 h-9 w-full rounded-md border border-border bg-surface px-3 font-mono text-xs text-primary placeholder:text-secondary/70 focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={tezosAccount.status === "resolving"}
            className="inline-flex h-9 w-full items-center justify-center rounded-md bg-brand-black px-3 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-60 cursor-pointer"
          >
            {tezosAccount.status === "resolving" ? "Resolving alias…" : "Resolve Alias via RPC"}
          </button>
        </form>

        {tezosAccount.error && (
          <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {tezosAccount.error}
          </div>
        )}

        {tezosAccount.tezosAddress && tezosAccount.evmAlias && (
          <div className="mt-4 space-y-2.5 rounded-md border border-border-subtle bg-surface-muted/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary">Resolved EVM alias</span>
              <div className="flex items-center gap-2">
                <AddressLink address={tezosAccount.evmAlias} chainId={network.chain.id} />
                <button
                  type="button"
                  onClick={handleCopyAlias}
                  className="rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-surface-muted cursor-pointer"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary">Michelson XTZ balance</span>
              <span className="font-mono font-medium text-primary tabular-nums">
                {nativeBalanceQuery.isLoading
                  ? "Loading…"
                  : nativeBalanceQuery.isError || nativeBalanceQuery.data === undefined
                    ? "Unavailable"
                    : `${formatUnits(nativeBalanceQuery.data, 6)} XTZ`}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary">NAC gateway</span>
              <span className="font-mono text-[11px] text-primary">
                {NAC_MICHELSON_GATEWAY.slice(0, 8)}…{NAC_MICHELSON_GATEWAY.slice(-6)}
              </span>
            </div>
          </div>
        )}

        <div className="mt-4 rounded-md border border-border-subtle bg-surface-muted/40 p-3 text-xs text-secondary">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-primary">
              {nacWritesEnabled
                ? "NAC Writes: Enabled (Feature Flag)"
                : "NAC Writes: Audit-Gated (Read-Only Preview)"}
            </span>
          </div>
          <p className="mt-1 leading-relaxed">
            {nacWritesEnabled
              ? "Experimental %call_evm write payloads target your resolved alias only."
              : "Portfolio tracking and dynamic RPC alias resolution are live now. %call_evm deposits stay behind a feature flag until Shadownet withdraw proof and security audit complete."}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {tezosAccount.tezosAddress ? (
            <button
              type="button"
              onClick={() => {
                disconnectTezosAccount();
                setInput("");
              }}
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted cursor-pointer"
            >
              Disconnect tz1
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
