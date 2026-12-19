import { getAddress, type Address } from "viem";
import { ETHERLINK_CHAIN_ID, OFFICIAL_MORPHO_ETHERLINK_CONTRACTS } from "@/lib/chain-config";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import { readVaultOnchain, type VaultOnchainState } from "@/lib/morpho-data/vault-onchain";
import {
  executeDeposit,
  executeWithdraw,
  planDeposit,
  planWithdraw,
  previewDepositShares,
  previewWithdrawCall,
  readDepositContext,
  readWithdrawContext,
} from "@/lib/vault-actions";

/**
 * Isolated Morpho Vault V1.1 (MetaMorpho) adapter for Tezos X EVM Mainnet (42793).
 * Never mixed with Vault V2 or Morpho Midnight fixed-term semantics.
 */
export const morphoV11Adapter = {
  kind: "morpho_v1_1" as const,
  chainId: ETHERLINK_CHAIN_ID,
  readDetailOnchain(vaultAddress: string): Promise<VaultOnchainState> {
    return readVaultOnchain(
      getMainnetClient(),
      getAddress(vaultAddress),
      OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.morpho,
    );
  },
  readDepositContext(vault: Address, account: Address, registryAsset?: string | null) {
    return readDepositContext(getMainnetClient(), { vault, account, registryAsset: registryAsset ?? null });
  },
  readWithdrawContext(vault: Address, account: Address, registryAsset?: string | null) {
    return readWithdrawContext(getMainnetClient(), { vault, account, registryAsset: registryAsset ?? null });
  },
  planDeposit,
  planWithdraw,
  previewDepositShares,
  previewWithdrawCall,
  executeDeposit,
  executeWithdraw,
};
