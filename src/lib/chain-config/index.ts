import { isAddress } from "viem";

export { etherlinkMainnet } from "./etherlink";

export const ETHERLINK_CHAIN_ID = 42793;
export const ETHERLINK_MAINNET_ID = 42793;
export const ETHERLINK_RPC_URL = "https://node.mainnet.etherlink.com";
export const ETHERLINK_EXPLORER_URL = "https://explorer.etherlink.com";

/**
 * Official Morpho deployments on Tezos X mainnet (EVM interface, chain 42793).
 * Source: Morpho's address registry, mirrored in `context/project-overview.md` and the
 * backend registry. Each address was checked on 2026-11-30: non-empty bytecode on mainnet,
 * and the factory's `MORPHO()` returns `morpho`. Addresses are configuration inputs, not
 * timeless constants. Re-verify before any contract interaction
 * (`node scripts/verify-morpho-addresses.mjs`).
 */
export const OFFICIAL_MORPHO_ETHERLINK_CONTRACTS = {
  morpho: "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e",
  metaMorphoFactoryV1_1: "0x997a79c3C04c5B9eb27d343ae126bcCFb5D74781",
  publicAllocator: "0x8b8B1bd41d36c06253203CD21463994aB752c1e6",
  bundler3: "0x69dc8086191437b55775b79C730BB3876397e7D1",
  generalAdapter1: "0xEabdAC78A7f0a9B3dF0e23D69A5a5fF7f580a910",
} as const;

/** True only when every entry is a well-formed address with a valid EIP-55 checksum. */
export function validateEtherlinkContracts(): boolean {
  return Object.values(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS).every((address) =>
    isAddress(address, { strict: true })
  );
}
