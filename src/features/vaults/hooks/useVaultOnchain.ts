"use client";

import { useQuery } from "@tanstack/react-query";
import { createPublicClient, getAddress, http, type PublicClient } from "viem";
import { ETHERLINK_CHAIN_ID, OFFICIAL_MORPHO_ETHERLINK_CONTRACTS } from "@/lib/chain-config";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
import { readVaultOnchain } from "@/lib/morpho-data/vault-onchain";
import type { VaultOpportunity } from "../types";

let mainnetClient: PublicClient | null = null;
function getMainnetClient(): PublicClient {
  mainnetClient ??= createPublicClient({ chain: etherlinkMainnet, transport: http(), batch: { multicall: false } });
  return mainnetClient;
}

/** On-chain reads are only wired for MetaMorpho V1.1 on Tezos X mainnet. Other vaults never fall back to it. */
export function supportsOnchainDetail(vault: VaultOpportunity): boolean {
  return vault.chain_id === ETHERLINK_CHAIN_ID && vault.version === "v1.1";
}

export function useVaultOnchain(vault: VaultOpportunity) {
  const enabled = supportsOnchainDetail(vault);
  return useQuery({
    queryKey: ["atlas", "vault-onchain", "v1", vault.chain_id, vault.vault_address.toLowerCase()],
    queryFn: () =>
      readVaultOnchain(
        getMainnetClient(),
        getAddress(vault.vault_address),
        OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.morpho,
      ),
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });
}
