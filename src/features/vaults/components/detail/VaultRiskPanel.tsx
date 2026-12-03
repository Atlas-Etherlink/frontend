"use client";

import React from "react";
import { AddressLink } from "@/components/ui/AddressLink";
import type { VaultOnchainState } from "@/lib/morpho-data/vault-onchain";
import { formatDuration, formatTokenAmount, formatUnixTime } from "@/lib/utils/onchain-format";
import type { VaultOpportunity } from "../../types";
import { canDeposit, describeRiskWarning } from "../../utils/risk";
import { RiskTierBadge } from "../RiskTierBadge";
import { DetailSection, FactList, Unavailable } from "./DetailSection";
import { OnchainState } from "./OnchainState";

type Query = React.ComponentProps<typeof OnchainState>["query"];

/**
 * Risk disclosure shown before any transaction UI: the reviewed tier and every warning,
 * then who controls the vault and any change that is scheduled to take effect.
 */
export function VaultRiskPanel({
  vault,
  query,
  supported = false,
}: {
  vault: VaultOpportunity;
  query?: Query;
  supported?: boolean;
}) {
  const warnings = vault.risk_warnings ?? [];

  return (
    <DetailSection
      id="risk"
      title="Risk"
      description="Atlas review of this vault, and who can change it."
      aside={<RiskTierBadge tier={vault.risk_tier} />}
    >
      {warnings.length > 0 ? (
        <ul className="space-y-2" aria-label="Risk warnings">
          {warnings.map((code) => (
            <li key={code} className="flex gap-2.5 rounded-md border border-amber-200/80 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600">
                <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
              </svg>
              <span>{describeRiskWarning(code)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-secondary">
          {vault.risk_tier ? "No specific warnings recorded." : "This vault has not been reviewed by Atlas."}
        </p>
      )}

      <dl className="mt-5 grid gap-4 border-y border-border-subtle py-3.5 text-xs text-secondary sm:grid-cols-3">
        <div>
          <dt className="font-medium">Atlas review</dt>
          <dd className="mt-0.5 text-sm text-primary">{vault.review ? `Approved ${vault.review.reviewed_at}` : "Unavailable"}</dd>
        </div>
        <div>
          <dt className="font-medium">Registry verification</dt>
          <dd className="mt-0.5 text-sm text-primary tabular-nums">
            {vault.verification ? `Block ${vault.verification.block_number.toLocaleString("en-US")}` : "Unavailable"}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Deposits</dt>
          <dd className="mt-0.5 text-sm text-primary">{canDeposit(vault) ? "Enabled" : "Not enabled yet"}</dd>
        </div>
      </dl>

      {query && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-primary">Control and pending changes</h3>
          <div className="mt-2">
            <OnchainState query={query} supported={supported} rows={5}>
              {(s) => <Governance chainId={vault.chain_id} state={s} />}
            </OnchainState>
          </div>
        </div>
      )}
    </DetailSection>
  );
}

function Role({ address, chainId, label, unsetText }: { address: string | null; chainId: number; label: string; unsetText: string }) {
  return address ? <AddressLink address={address} chainId={chainId} label={label} /> : <span className="text-amber-800">{unsetText}</span>;
}

function Governance({ chainId, state: s }: { chainId: number; state: VaultOnchainState }) {
  const pending: Array<{ label: string; value: React.ReactNode }> = [];
  if (s.pendingTimelock) {
    pending.push({
      label: "Timelock change",
      value: `To ${formatDuration(s.pendingTimelock.value)}, from ${formatUnixTime(s.pendingTimelock.validAt)}`,
    });
  }
  if (s.pendingGuardian) {
    pending.push({
      label: "Guardian change",
      value: (
        <span>
          <AddressLink address={s.pendingGuardian.value} chainId={chainId} label="Pending guardian" /> from{" "}
          {formatUnixTime(s.pendingGuardian.validAt)}
        </span>
      ),
    });
  }
  for (const m of s.markets) {
    const name = m.isIdle ? "Idle market" : `${m.collateral?.symbol ?? "Unknown"} market`;
    if (m.pendingCap) {
      pending.push({
        label: `${name} cap`,
        value: `To ${formatTokenAmount(m.pendingCap.value, s.asset.decimals, s.asset.symbol)}, from ${formatUnixTime(m.pendingCap.validAt)}`,
      });
    }
    if (m.removableAt > 0n) {
      pending.push({ label: `${name} removal`, value: `Removable from ${formatUnixTime(m.removableAt)}` });
    }
  }

  return (
    <>
      <FactList
        items={[
          { label: "Owner", hint: "Can change every setting", value: <AddressLink address={s.owner} chainId={chainId} label="Owner" /> },
          { label: "Curator", hint: "Manages markets and caps", value: <Role address={s.curator} chainId={chainId} label="Curator" unsetText="Not set (owner acts directly)" /> },
          { label: "Guardian", hint: "Can veto pending changes", value: <Role address={s.guardian} chainId={chainId} label="Guardian" unsetText="Not set (no veto)" /> },
          {
            label: "Timelock",
            hint: "Delay before risk-increasing changes apply",
            value: s.timelockSeconds === 0n ? <span className="text-amber-800">{formatDuration(0n)}</span> : formatDuration(s.timelockSeconds),
          },
          { label: "Fee recipient", value: <Role address={s.feeRecipient} chainId={chainId} label="Fee recipient" unsetText="Not set" /> },
          { label: "Allocators", value: <Unavailable>Not listed (needs event history)</Unavailable> },
        ]}
      />
      <div className="mt-4">
        <h4 className="text-xs font-semibold text-secondary">Pending changes</h4>
        {pending.length > 0 ? (
          <div className="mt-1">
            <FactList items={pending} />
          </div>
        ) : (
          <p className="mt-1 text-sm text-secondary">
            None at block {s.blockNumber.toLocaleString("en-US")}.
            {s.timelockSeconds === 0n && " With no timelock, changes can apply without a waiting period."}
          </p>
        )}
      </div>
    </>
  );
}
