"use client";

import React from "react";
import { NETWORKS, NETWORK_ORDER } from "@/lib/chain-config/networks";
import { useNetwork } from "@/components/providers/NetworkProvider";

/** Bottom bar that switches the app between Mainnet, Previewnet and Shadownet. */
export function NetworkSwitcher() {
  const { network, setNetwork } = useNetwork();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div
        role="group"
        aria-label="Network"
        className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1 shadow-pill"
      >
        {NETWORK_ORDER.map((id) => {
          const item = NETWORKS[id];
          const active = item.id === network.id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setNetwork(id)}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                active ? "bg-brand-black text-white" : "text-secondary hover:text-primary"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${item.isTestnet ? "bg-amber-400" : "bg-emerald-500"}`}
              />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
