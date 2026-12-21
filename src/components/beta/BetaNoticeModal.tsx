"use client";

import Link from "next/link";
import React, { useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

export const BETA_NOTICE_STORAGE_KEY = "atlas_beta_notice_accepted_v1";

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === BETA_NOTICE_STORAGE_KEY || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getClientSnapshot(): boolean {
  try {
    return window.localStorage.getItem(BETA_NOTICE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  // Never render the modal during SSR to prevent hydration mismatch.
  return true;
}

export function BetaNoticeModal() {
  const titleId = useId();
  const accepted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  if (accepted || typeof document === "undefined") return null;

  const accept = () => {
    try {
      window.localStorage.setItem(BETA_NOTICE_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions).
    }
    emitChange();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-popover space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Beta
          </span>
          <h2 id={titleId} className="text-lg font-semibold tracking-tight text-primary">
            Atlas is in Beta
          </h2>
        </div>

        <div className="space-y-2.5 text-sm leading-relaxed text-secondary">
          <p>
            Atlas is an early beta, non-custodial interface for Morpho vaults on Tezos X and supported EVM
            networks.
          </p>
          <p>
            DeFi protocols involve smart-contract, bridge, oracle, and market risks. Atlas is provided as-is and
            is <strong className="font-semibold text-primary">not responsible for any losses</strong>. Please
            verify every transaction and use with care.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
          <button
            type="button"
            onClick={accept}
            className="h-11 flex-1 rounded-lg bg-brand-black px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            I understand, continue
          </button>
          <Link
            href="/docs"
            onClick={accept}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary transition-colors duration-150 hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Read documentation
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
