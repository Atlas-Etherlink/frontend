import React from "react";
import type { VaultOpportunity } from "../../types";
import { canDeposit, describeRiskWarning } from "../../utils/risk";
import { RiskTierBadge } from "../RiskTierBadge";

/**
 * Risk disclosure shown before any transaction UI: tier, every warning,
 * review provenance, onchain verification, and whether deposits are enabled.
 */
export function VaultRiskPanel({ vault }: { vault: VaultOpportunity }) {
  const warnings = vault.risk_warnings ?? [];

  return (
    <section
      aria-labelledby="vault-risk-heading"
      className="rounded-3xl border border-border/80 bg-surface p-6 sm:p-8 shadow-pill space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="vault-risk-heading" className="font-serif text-2xl text-primary">
          Risk
        </h2>
        <RiskTierBadge tier={vault.risk_tier} />
      </div>

      {warnings.length > 0 ? (
        <ul className="space-y-2" aria-label="Risk warnings">
          {warnings.map((code) => (
            <li key={code} className="flex gap-2 text-sm text-primary">
              <span aria-hidden="true" className="text-amber-600">
                ⚠
              </span>
              <span>{describeRiskWarning(code)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-secondary">
          {vault.risk_tier ? "No specific warnings recorded." : "This vault has not been reviewed by Atlas."}
        </p>
      )}

      <dl className="grid gap-3 border-t border-border-subtle pt-4 text-xs text-secondary sm:grid-cols-3">
        <div>
          <dt className="font-medium">Atlas review</dt>
          <dd className="mt-0.5 text-primary">
            {vault.review ? `Approved ${vault.review.reviewed_at}` : "Unavailable"}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Onchain verification</dt>
          <dd className="mt-0.5 text-primary tabular-nums">
            {vault.verification ? `Verified at block ${vault.verification.block_number.toLocaleString("en-US")}` : "Unavailable"}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Deposits</dt>
          <dd className="mt-0.5 text-primary">{canDeposit(vault) ? "Enabled" : "Not enabled yet"}</dd>
        </div>
      </dl>
    </section>
  );
}
