"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { NETWORKS, NETWORK_ORDER } from "@/lib/chain-config/networks";
import { useNetwork } from "@/store/network";

/** Footer dropdown that switches the app between Mainnet, Previewnet and Shadownet. Opens upward. */
export function NetworkMenu() {
  const { network, setNetwork } = useNetwork();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Network: ${network.label}. Change network`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-secondary transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${network.isTestnet ? "bg-warning" : "bg-positive"}`}
        />
        {network.label}
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
          <path d="m6 15 6-6 6 6" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Network"
          className="absolute bottom-full left-0 z-40 mb-2 w-56 rounded-2xl border border-border bg-surface p-1.5 shadow-xl"
        >
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Network</p>
          {NETWORK_ORDER.map((id) => {
            const item = NETWORKS[id];
            const active = item.id === network.id;
            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setNetwork(id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
                  active ? "bg-surface-muted font-semibold text-primary" : "text-secondary hover:bg-surface-muted hover:text-primary"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${item.isTestnet ? "bg-warning" : "bg-positive"}`}
                />
                <span className="flex-1">{item.label}</span>
                {item.isTestnet && <span className="text-[11px] text-muted">testnet</span>}
                {active && (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4">
                    <path d="m5 12 5 5L20 7" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
