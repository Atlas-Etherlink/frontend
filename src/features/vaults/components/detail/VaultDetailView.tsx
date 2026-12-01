"use client";

import React from "react";
import { supportsOnchainDetail, useVaultOnchain } from "../../hooks/useVaultOnchain";
import type { VaultOpportunity } from "../../types";
import { VaultActionRail } from "./VaultActionRail";
import { VaultAllocationsSection } from "./VaultAllocationsSection";
import { VaultDetailHeader } from "./VaultDetailHeader";
import { VaultOverviewSection, VaultStrategySection } from "./VaultOverviewSection";
import { VaultActivitySection, VaultRewardsSection } from "./VaultRewardsActivity";
import { VaultRiskPanel } from "./VaultRiskPanel";
import { VaultSectionNav } from "./VaultSectionNav";

interface VaultDetailViewProps {
  vault: VaultOpportunity;
}

export function VaultDetailView({ vault }: VaultDetailViewProps) {
  const query = useVaultOnchain(vault);
  const supported = supportsOnchainDetail(vault);

  return (
    <div className="space-y-6">
      <VaultDetailHeader vault={vault} onchain={query.data} />

      {/* Mobile: the rail (risk summary, then deposit) comes before the detail sections. Desktop: right column. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="lg:col-start-2 lg:row-start-1 lg:self-stretch">
          <VaultActionRail vault={vault} />
        </div>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <VaultSectionNav />
          <VaultOverviewSection vault={vault} query={query} supported={supported} />
          <VaultStrategySection query={query} supported={supported} />
          <VaultAllocationsSection chainId={vault.chain_id} query={query} supported={supported} />
          <VaultRiskPanel vault={vault} query={query} supported={supported} />
          <VaultRewardsSection vault={vault} />
          <VaultActivitySection vault={vault} />
        </div>
      </div>
    </div>
  );
}
