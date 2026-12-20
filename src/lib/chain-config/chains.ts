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

export interface TezosXDepositToken {
  symbol: "USDC" | "XTZ" | "WXTZ" | "WETH";
  name: string;
  address: Address;
  decimals: number;
  isNative: boolean;
}

/**
 * Supported origin tokens for Tezos X (42793) wallets when depositing via LI.FI or directly.
 * USDT is intentionally excluded (discontinued on Tezos).
 */
export const TEZOS_X_DEPOSIT_TOKENS: readonly TezosXDepositToken[] = [
  {
    symbol: "USDC",
    name: "USD Coin",
    address: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
    decimals: 6,
    isNative: false,
  },
  {
    symbol: "XTZ",
    name: "Tez (native)",
    address: "0x0000000000000000000000000000000000000000",
    decimals: 18,
    isNative: true,
  },
  {
    symbol: "WXTZ",
    name: "Wrapped XTZ",
    address: "0xc9B53AB2679f573e480d01e0f49e2B5CFB7a3EAb",
    decimals: 18,
    isNative: false,
  },
  {
    symbol: "WETH",
    name: "Wrapped Ether",
    address: "0xfc24f770F94edBca6D6f885E12d4317320BcB401",
    decimals: 18,
    isNative: false,
  },
];

export const TEZOS_X_DEFAULT_DEPOSIT_TOKEN = TEZOS_X_DEPOSIT_TOKENS[0]!;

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
