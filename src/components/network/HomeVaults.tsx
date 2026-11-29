"use client";

import React from "react";
import { VaultsExplorer } from "@/features/vaults";
import { useNetwork } from "@/components/providers/NetworkProvider";
import { TestnetPanel } from "./TestnetPanel";

/** Mainnet shows the Earn catalog. Other networks show an explicit "no vaults" panel. */
export function HomeVaults() {
  const { network } = useNetwork();
  if (!network.hasApprovedVaults) {
    return <TestnetPanel network={network} />;
  }
  return (
    <>
      <VaultsExplorer title="Vaults" source="approved" />
      <VaultsExplorer title="Other chains (read-only)" source="crossChain" />
    </>
  );
}
