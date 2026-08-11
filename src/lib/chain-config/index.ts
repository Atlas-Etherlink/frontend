import { isAddress, type Address } from "viem";
import { z } from "zod";

export const ETHERLINK_CHAIN_ID = 42793 as const;

export const ETHERLINK_RPC_URL = "https://node.mainnet.etherlink.com" as const;
export const ETHERLINK_EXPLORER_URL = "https://explorer.etherlink.com" as const;

export const ETHERLINK_NATIVE_CURRENCY = {
  name: "Tezos",
  symbol: "XTZ",
  decimals: 18,
} as const;

export const OFFICIAL_MORPHO_ETHERLINK_CONTRACTS = {
  morpho: "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e",
  metaMorphoFactoryV1_1: "0x997a79c3C04c5B9eb27d343ae126bcCFb5D74781",
  publicAllocator: "0x8b8B1bd41d36c06253203CD21463994aB752c1e6",
  bundler3: "0x69dc8086191437b55775b79C730BB3876397e7D1",
  generalAdapter1: "0xEabdAC78A7f0a9B3dF0e23D69A5a5fF7f580a910",
} as const;

export const evmAddressSchema = z.string().refine((val): val is Address => isAddress(val), {
  message: "Invalid EVM address format",
});

export function validateEtherlinkContracts() {
  for (const [name, address] of Object.entries(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS)) {
    const result = evmAddressSchema.safeParse(address);
    if (!result.success) {
      throw new Error(`Invalid contract address for ${name}: ${address}`);
    }
  }
  return true;
}

export const ETHERLINK_CHAIN_CONFIG_READINESS = true as const;
