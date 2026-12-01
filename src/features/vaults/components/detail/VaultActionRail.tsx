"use client";

import React from "react";
import type { VaultOpportunity } from "../../types";
import { canDeposit, riskTierLabel } from "../../utils/risk";
import { DepositForm } from "./DepositForm";

/**
 * Right-hand rail. Risk comes first. The deposit form renders only when the approved registry
 * enables deposits for this vault; otherwise the rail says why deposits are closed.
 */
export function VaultActionRail({ vault }: { vault: VaultOpportunity }) {
  const warnings = vault.risk_warnings ?? [];
  const depositOpen = canDeposit(vault);
  const tierTone =
    vault.risk_tier === "standard"
      ? "border-border bg-surface-muted text-primary"
      : vault.risk_tier === "high"
        ? "border-red-200 bg-red-50 text-red-900"
        : "border-amber-200 bg-amber-50 text-amber-950";

  return (
    <aside aria-label="Deposit" className="space-y-4 lg:sticky lg:top-24">
      <div className={`rounded-3xl border p-5 ${tierTone}`}>
        <p className="text-sm font-semibold">{riskTierLabel(vault.risk_tier)}</p>
        <p className="mt-1 text-sm opacity-90">
          {warnings.length > 0
            ? `${warnings.length} risk ${warnings.length === 1 ? "warning" : "warnings"} recorded by the Atlas review.`
            : "No specific warnings recorded."}
        </p>
        <a href="#risk" className="mt-3 inline-block text-sm font-semibold underline underline-offset-2">
          Read the risks
        </a>
      </div>

      <div className="rounded-3xl border border-border bg-surface p-5 shadow-pill">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl text-primary">Deposit</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              depositOpen ? "bg-emerald-50 text-emerald-800" : "bg-surface-muted text-secondary"
            }`}
          >
            {depositOpen ? "Open" : "Closed"}
          </span>
        </div>
        {depositOpen ? (
          <div className="mt-4">
            <DepositForm vault={vault} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-secondary text-pretty">
            Atlas has not enabled deposits into this vault. It is listed for review and comparison only.
          </p>
        )}
        <p className="mt-3 text-xs text-muted">Yield is variable and depends on borrower demand.</p>
      </div>
    </aside>
  );
}
