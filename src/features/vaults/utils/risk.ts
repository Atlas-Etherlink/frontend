import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import type { RiskTier, VaultOpportunity } from "../types";

/** Human-readable text for backend risk-warning codes (see backend docs/vault-reviews). */
export const RISK_WARNING_LABELS: Record<string, string> = {
  timelock_zero: "Owner can change markets and caps instantly (no timelock)",
  no_guardian: "No guardian can veto risky changes",
  no_curator_role: "No separate curator; the owner manages allocations directly",
  rwa_collateral: "Lends against tokenized real-world assets with oracle and redemption risk",
  high_lltv: "High liquidation threshold (LLTV) on collateral markets",
  high_utilization_limited_withdrawals: "High utilization: only part of deposits can be withdrawn right now",
  performance_fee_15pct: "15% performance fee on yield",
  single_market_concentration: "All deposits are lent in a single market",
  small_tvl: "Small vault size",
  curator_label_unverified: "Curator name comes from the vault name and is not verified",
};

export const RISK_TIER_LABELS: Record<RiskTier, string> = {
  standard: "Standard risk",
  elevated: "Elevated risk",
  high: "High risk",
};

/** Falls back to a readable version of an unknown code rather than hiding it. */
export function describeRiskWarning(code: string): string {
  const known = RISK_WARNING_LABELS[code];
  if (known) return known;
  const words = code.replace(/[_-]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "Unspecified risk";
}

export function riskTierLabel(tier: RiskTier | undefined): string {
  return tier ? RISK_TIER_LABELS[tier] : "Not reviewed";
}

/** A deposit control may only render when the approved registry enables it. */
export function canDeposit(vault: VaultOpportunity): boolean {
  return vault.depositable_from_tezos_x === true && (vault.feature_flags ?? []).includes("deposit");
}

/**
 * A withdraw control may only render when the approved registry enables it for a Tezos X vault.
 * It must not depend on `depositable_from_tezos_x`: the backend derives that from the deposit flag,
 * and users must still be able to exit after deposits close.
 */
export function canWithdraw(vault: VaultOpportunity): boolean {
  return vault.chain_id === ETHERLINK_CHAIN_ID && (vault.feature_flags ?? []).includes("withdraw");
}
