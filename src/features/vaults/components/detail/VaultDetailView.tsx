"use client";

import React from "react";
import type { VaultOpportunity } from "../../types";
import { VaultDetailHeader } from "./VaultDetailHeader";
import { VaultRiskPanel } from "./VaultRiskPanel";

interface VaultDetailViewProps {
  vault: VaultOpportunity;
}

export function VaultDetailView({ vault }: VaultDetailViewProps) {
  return (
    <div className="space-y-8">
      <VaultDetailHeader vault={vault} />
      {/* Risk disclosure comes before any future transaction UI. */}
      <VaultRiskPanel vault={vault} />
    </div>
  );
}
