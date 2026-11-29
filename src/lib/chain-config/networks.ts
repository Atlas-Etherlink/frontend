import { defineChain, type Chain } from "viem";
import { etherlinkMainnet } from "./etherlink";

export type NetworkId = "mainnet" | "previewnet" | "shadownet";

export const DEFAULT_NETWORK_ID: NetworkId = "mainnet";

export interface AtlasNetwork {
  id: NetworkId;
  label: string;
  chain: Chain;
  isTestnet: boolean;
  /** Only networks with reviewed Morpho vaults show the Earn catalog. Never reuse another network's data. */
  hasApprovedVaults: boolean;
  michelsonRpcUrl: string;
  faucetUrl?: string;
  /** What this network is used for in Atlas, shown on the testnet panel. */
  purpose: string;
  /** Test-only contracts Atlas deployed here (address is identity). */
  probeContracts?: ReadonlyArray<{ name: string; address: `0x${string}` }>;
}

// Chain IDs and RPCs were probed on 2026-11-29/30 (eth_chainId). Re-verify before relying on them.
export const etherlinkShadownet = defineChain({
  id: 127823,
  name: "Etherlink Shadownet",
  nativeCurrency: { name: "Tezos", symbol: "XTZ", decimals: 18 },
  rpcUrls: { default: { http: ["https://node.shadownet.etherlink.com"] } },
  blockExplorers: {
    default: { name: "Shadownet Explorer", url: "https://shadownet.explorer.etherlink.com" },
  },
  testnet: true,
});

export const tezosXPreviewnet = defineChain({
  id: 128064,
  name: "Tezos X Previewnet",
  nativeCurrency: { name: "Tezos", symbol: "XTZ", decimals: 18 },
  rpcUrls: { default: { http: ["https://evm.previewnet.tezosx.nomadic-labs.com"] } },
  blockExplorers: {
    default: { name: "Previewnet Blockscout", url: "https://blockscout.previewnet.tezosx.nomadic-labs.com" },
  },
  testnet: true,
});

export const NETWORKS: Record<NetworkId, AtlasNetwork> = {
  mainnet: {
    id: "mainnet",
    label: "Mainnet",
    chain: etherlinkMainnet,
    isTestnet: false,
    hasApprovedVaults: true,
    michelsonRpcUrl: "https://michelson.etherlink.mainnet.octez.io",
    purpose: "Earn on Tezos X: reviewed Morpho V1.1 vaults.",
  },
  previewnet: {
    id: "previewnet",
    label: "Previewnet",
    chain: tezosXPreviewnet,
    isTestnet: true,
    hasApprovedVaults: false,
    michelsonRpcUrl: "https://michelson.previewnet.tezosx.nomadic-labs.com",
    faucetUrl: "https://faucet.previewnet.tezosx.nomadic-labs.com/",
    purpose:
      "Tezos X preview network for NAC and tz1 experiments. Morpho is not deployed here. It can be reset without notice.",
  },
  shadownet: {
    id: "shadownet",
    label: "Shadownet",
    chain: etherlinkShadownet,
    isTestnet: true,
    hasApprovedVaults: false,
    michelsonRpcUrl: "https://michelson.etherlink.shadownet.octez.io",
    purpose:
      "Persistent testnet for the tz1 deposit proof of concept (NAC). Morpho is not deployed here, so it uses test-only probe contracts.",
    probeContracts: [
      { name: "NacProbe", address: "0xB7Df952BB25E8e21464EFaF042eDe07539397AAb" },
      { name: "ProbeAsset", address: "0xd18CfceAb62B6BfA48B6B3a2079e81eE3f11E8E3" },
      { name: "ProbeVault", address: "0xb19aA9f4A37E0a279d459a73a2a1BD61334f11AD" },
    ],
  },
};

export const NETWORK_ORDER: readonly NetworkId[] = ["mainnet", "previewnet", "shadownet"];

export function isNetworkId(value: unknown): value is NetworkId {
  return typeof value === "string" && value in NETWORKS;
}
