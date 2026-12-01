import React from "react";
import { explorerAddressUrl } from "@/lib/chain-config/explorer";
import type { VaultOpportunity } from "../../types";
import { DetailSection } from "./DetailSection";

export function VaultRewardsSection({ vault }: { vault: VaultOpportunity }) {
  const rewards = vault.metrics.rewards ?? [];
  return (
    <DetailSection id="rewards" title="Rewards" description="Incentives paid on top of the lending yield, as APR.">
      {rewards.length > 0 ? (
        <ul className="space-y-2 text-sm">
          {rewards.map((r, i) => (
            <li key={`${r.asset?.address ?? i}`} className="flex justify-between">
              <span className="text-primary">{r.asset?.symbol ?? "Unknown token"}</span>
              <span className="tabular-nums text-secondary">
                {r.supplyApr !== undefined ? `${(r.supplyApr * 100).toFixed(2)}% APR` : "APR unavailable"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-surface-muted px-4 py-3 text-sm text-secondary text-pretty">
          No verified reward campaigns for this vault. Atlas does not show rewards on Tezos X until the campaign data is
          checked, so any external incentives are not included here.
        </p>
      )}
    </DetailSection>
  );
}

export function VaultActivitySection({ vault }: { vault: VaultOpportunity }) {
  const url = explorerAddressUrl(vault.chain_id, vault.vault_address);
  return (
    <DetailSection id="activity" title="Activity" description="Deposits, withdrawals, and configuration changes.">
      <p className="rounded-2xl bg-surface-muted px-4 py-3 text-sm text-secondary text-pretty">
        Activity history is not indexed for Tezos X yet.{" "}
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-2 hover:text-accent"
          >
            View transactions on the explorer
          </a>
        )}
      </p>
    </DetailSection>
  );
}
