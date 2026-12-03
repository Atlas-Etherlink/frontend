"use client";

import React, { useId, useState } from "react";
import { summarizeStatus, type OverallTone } from "@/lib/system-status/checks";
import type { Health } from "@/store/app";
import { appStore } from "@/store/app";
import { useStore } from "@/store/createStore";
import { useNetwork } from "@/store/network";

const TONE_DOT: Record<OverallTone, string> = {
  checking: "bg-muted",
  good: "bg-positive",
  partial: "bg-warning",
  down: "bg-danger",
};

const HEALTH_LABEL: Record<Health, string> = {
  checking: "Checking…",
  good: "Good",
  delayed: "Delayed",
  na: "Not used on this network",
};

/** Overall system status. Details (selected network RPC, Atlas API) show on hover or keyboard focus. */
export function StatusPill() {
  const { network } = useNetwork();
  const chain = useStore(appStore, (s) => s.chain);
  const api = useStore(appStore, (s) => s.api);
  const [showDetails, setShowDetails] = useState(false);
  const detailsId = useId();
  const summary = summarizeStatus({ chain, api });

  return (
    <div
      className="relative"
      onMouseEnter={() => setShowDetails(true)}
      onMouseLeave={() => setShowDetails(false)}
    >
      <button
        type="button"
        aria-describedby={showDetails ? detailsId : undefined}
        onFocus={() => setShowDetails(true)}
        onBlur={() => setShowDetails(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setShowDetails(false);
        }}
        className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${TONE_DOT[summary.tone]}`} />
        <span data-testid="status-label">{summary.label}</span>
      </button>

      {showDetails && (
        <div
          id={detailsId}
          role="tooltip"
          className="absolute bottom-full left-0 z-40 mb-1.5 w-60 rounded-lg border border-border bg-surface p-3 text-xs shadow-popover"
        >
          <dl className="space-y-1.5">
            <div className="flex justify-between gap-3">
              <dt className="text-secondary">{network.label} RPC</dt>
              <dd className="font-medium text-primary">{HEALTH_LABEL[chain]}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-secondary">Atlas API</dt>
              <dd className="text-right font-medium text-primary">{HEALTH_LABEL[api]}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
