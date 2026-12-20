"use client";

import React, { useState } from "react";
import { HeroSection } from "@/components/hero/HeroSection";
import { VaultsExplorer } from "@/features/vaults";
import { useNetwork } from "@/store/network";
import { TestnetPanel } from "./TestnetPanel";

/** Mainnet shows one unified Morpho-style Earn table. Other networks show an explicit empty panel. */
export function HomeVaults() {
  const { network } = useNetwork();
  const [totalDepositsUsd, setTotalDepositsUsd] = useState<number | null>(null);

  if (!network.hasApprovedVaults) {
    return (
      <div className="space-y-6">
        <HeroSection />
        <TestnetPanel network={network} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <HeroSection totalDepositsUsd={totalDepositsUsd} />
      <VaultsExplorer source="unified" onTotalDepositsChange={setTotalDepositsUsd} />
    </div>
  );
}
