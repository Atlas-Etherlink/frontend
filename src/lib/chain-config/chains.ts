import { defineChain, type Address, type Chain } from "viem";
import { base, mainnet } from "viem/chains";
import { etherlinkMainnet } from "./etherlink";

export const BASE_CHAIN_ID = 8453;
export const ETHEREUM_CHAIN_ID = 1;

export const baseMainnet = defineChain({
  ...base,
  testnet: false,
});

export const ethereumMainnet = defineChain({
  ...mainnet,
  testnet: false,
});

/** Canonical Angle / Merkl v4 Distributor proxy deployed at the same address across EVM chains. */
export const MERKL_DISTRIBUTOR_ADDRESS: Address = "0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae";

export const EXECUTION_CHAINS: Record<number, Chain> = {
  [etherlinkMainnet.id]: etherlinkMainnet,
  [baseMainnet.id]: baseMainnet,
  [ethereumMainnet.id]: ethereumMainnet,
};

/** Reviewed canonical USDC addresses per supported mainnet chain (used as origin token for cross-chain intents). */
export const CANONICAL_USDC_BY_CHAIN: Record<number, { address: Address; decimals: number; symbol: string }> = {
  42793: {
    address: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
    decimals: 6,
    symbol: "USDC",
  },
  8453: {
    address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    decimals: 6,
    symbol: "USDC",
  },
  1: {
    address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    decimals: 6,
    symbol: "USDC",
  },
};

export function getExecutionChain(chainId: number): Chain | null {
  return EXECUTION_CHAINS[chainId] ?? null;
}

export function chainDisplayName(chainId: number): string {
  switch (chainId) {
    case 42793:
      return "Tezos X (Etherlink)";
    case 8453:
      return "Base";
    case 1:
      return "Ethereum";
    case 128064:
      return "Tezos X Previewnet";
    case 127823:
      return "Etherlink Shadownet";
    default:
      return `Chain ${chainId}`;
  }
}
