"use client";

import React, { useId, useState } from "react";
import type { VaultOpportunity } from "../../types";
import { canDeposit, canWithdraw, riskTierLabel } from "../../utils/risk";
import { DepositForm } from "./DepositForm";
import { WithdrawForm } from "./WithdrawForm";

type Action = "deposit" | "withdraw";
const ACTION_LABELS: Record<Action, string> = { deposit: "Deposit", withdraw: "Withdraw" };

/**
 * Right-hand rail. Risk comes first. Deposit and withdraw forms render only for the actions the approved
 * registry enables for this vault; with neither enabled, the rail says why deposits are closed.
 */
export function VaultActionRail({ vault }: { vault: VaultOpportunity }) {
  const warnings = vault.risk_warnings ?? [];
  const deposit = canDeposit(vault);
  const actions = [...(deposit ? (["deposit"] as const) : []), ...(canWithdraw(vault) ? (["withdraw"] as const) : [])];
  const [tab, setTab] = useState<Action>("deposit");
  const active: Action = actions.includes(tab) ? tab : (actions[0] ?? "deposit");
  const tabsId = useId();
  const tierTone =
    vault.risk_tier === "standard"
      ? "border-border bg-surface-muted text-primary"
      : vault.risk_tier === "high"
        ? "border-red-200 bg-red-50 text-red-900"
        : "border-amber-200 bg-amber-50 text-amber-950";

  return (
    <aside aria-label="Deposit and withdraw" className="space-y-4 lg:sticky lg:top-20">
      <div className={`rounded-lg border p-4 ${tierTone}`}>
        <p className="text-sm font-semibold">{riskTierLabel(vault.risk_tier)}</p>
        <p className="mt-1 text-sm opacity-90">
          {warnings.length > 0
            ? `${warnings.length} risk ${warnings.length === 1 ? "warning" : "warnings"} recorded by the Atlas review.`
            : "No specific warnings recorded."}
        </p>
        <a href="#risk" className="mt-2.5 inline-block text-sm font-semibold underline underline-offset-2">
          Read the risks
        </a>
      </div>

      <div className="rounded-lg border border-border bg-surface p-5">
        {actions.length === 0 ? (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-primary">Deposit</h2>
              <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium text-secondary">Closed</span>
            </div>
            <p className="mt-2 text-sm text-secondary text-pretty">
              Atlas has not enabled deposits into this vault. It is listed for review and comparison only.
            </p>
          </>
        ) : (
          <>
            {actions.length === 1 ? (
              <h2 className="text-base font-semibold text-primary">{ACTION_LABELS[active]}</h2>
            ) : (
              <div role="tablist" aria-label="Vault action" className="flex border-b border-border">
                {actions.map((action) => (
                  <button
                    key={action}
                    type="button"
                    role="tab"
                    id={`${tabsId}-${action}`}
                    aria-selected={active === action}
                    aria-controls={`${tabsId}-panel`}
                    onClick={() => setTab(action)}
                    className={`-mb-px flex-1 border-b-2 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer ${
                      active === action
                        ? "border-primary text-primary"
                        : "border-transparent text-secondary hover:text-primary"
                    }`}
                  >
                    {ACTION_LABELS[action]}
                  </button>
                ))}
              </div>
            )}
            {!deposit && (
              <p className="mt-2 text-xs text-secondary">Atlas has closed new deposits into this vault. You can still withdraw.</p>
            )}
            <div
              id={`${tabsId}-panel`}
              role={actions.length > 1 ? "tabpanel" : undefined}
              aria-labelledby={actions.length > 1 ? `${tabsId}-${active}` : undefined}
              className="mt-4"
            >
              {active === "deposit" ? <DepositForm vault={vault} /> : <WithdrawForm vault={vault} />}
            </div>
          </>
        )}
        <p className="mt-3 text-xs text-muted">Yield is variable and depends on borrower demand.</p>
      </div>
    </aside>
  );
}
