"use client";

import React, { useEffect, useRef, useState } from "react";
import { TokenIcon } from "@/components/ui/TokenIcon";
import { TEZOS_X_DEPOSIT_TOKENS, type TezosXDepositToken } from "@/lib/chain-config/chains";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import type { TezosWalletTokenBalance } from "../../hooks/useTezosWalletTokens";

interface TezosTokenSelectorProps {
  selected: TezosXDepositToken;
  onSelect: (token: TezosXDepositToken) => void;
  balances?: TezosWalletTokenBalance[] | undefined;
  disabled?: boolean | undefined;
}

export function TezosTokenSelector({
  selected,
  onSelect,
  balances,
  disabled = false,
}: TezosTokenSelectorProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const rows: TezosWalletTokenBalance[] =
    balances && balances.length > 0
      ? balances
      : TEZOS_X_DEPOSIT_TOKENS.map((token) => ({ token, balance: 0n }));

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select deposit token, currently ${selected.symbol}`}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2 text-xs font-semibold text-primary transition-colors duration-150 hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 cursor-pointer"
      >
        <TokenIcon symbol={selected.symbol} className="h-4 w-4" />
        <span>{selected.symbol}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-secondary" aria-hidden="true">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Tezos X wallet tokens"
          className="absolute right-0 top-full z-40 mt-1.5 w-52 overflow-hidden rounded-lg border border-border bg-surface p-1 shadow-popover"
        >
          {rows.map(({ token, balance }) => {
            const active = token.symbol === selected.symbol;
            return (
              <li key={token.symbol} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(token);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors duration-150 cursor-pointer ${
                    active ? "bg-surface-muted font-semibold text-primary" : "text-primary hover:bg-surface-muted/70"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <TokenIcon symbol={token.symbol} className="h-5 w-5" />
                    <span className="flex flex-col leading-tight">
                      <span className="font-semibold text-primary">{token.symbol}</span>
                      <span className="text-[11px] font-normal text-secondary truncate">{token.name}</span>
                    </span>
                  </span>
                  {balances && (
                    <span className="whitespace-nowrap font-mono text-[11px] text-secondary tabular-nums">
                      {formatTokenAmount(balance, token.decimals, null)}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
