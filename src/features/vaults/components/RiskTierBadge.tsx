import React from "react";
import { Badge } from "@/components/ui/Badge";
import type { RiskTier } from "../types";
import { riskTierLabel } from "../utils/risk";

const VARIANT: Record<RiskTier, "default" | "warning" | "danger"> = {
  standard: "default",
  elevated: "warning",
  high: "danger",
};

/** Risk tier conveyed by text and a symbol, never by colour alone. */
export function RiskTierBadge({ tier }: { tier: RiskTier | undefined }) {
  if (!tier) {
    return <Badge variant="outline">Not reviewed</Badge>;
  }
  return (
    <Badge variant={VARIANT[tier]} data-risk-tier={tier}>
      <span aria-hidden="true">{tier === "standard" ? "●" : "▲"}</span>
      {riskTierLabel(tier)}
    </Badge>
  );
}
