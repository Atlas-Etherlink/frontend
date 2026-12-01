import { getAddress } from "viem";
import { describe, expect, it } from "vitest";
import {
  OFFICIAL_MORPHO_ETHERLINK_CONTRACTS,
  ETHERLINK_CHAIN_ID,
  validateEtherlinkContracts,
} from "./index";

describe("chain-config", () => {
  it("should have Etherlink mainnet chain ID 42793", () => {
    expect(ETHERLINK_CHAIN_ID).toBe(42793);
  });

  it("pins the official Morpho addresses that were verified on mainnet", () => {
    // A format-only check once let two addresses with no bytecode on mainnet through.
    expect(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS).toEqual({
      morpho: "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e",
      metaMorphoFactoryV1_1: "0x997a79c3C04c5B9eb27d343ae126bcCFb5D74781",
      publicAllocator: "0x8b8B1bd41d36c06253203CD21463994aB752c1e6",
      bundler3: "0x69dc8086191437b55775b79C730BB3876397e7D1",
      generalAdapter1: "0xEabdAC78A7f0a9B3dF0e23D69A5a5fF7f580a910",
    });
  });

  it("uses EIP-55 checksummed addresses", () => {
    for (const address of Object.values(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS)) {
      expect(getAddress(address)).toBe(address);
    }
    expect(validateEtherlinkContracts()).toBe(true);
  });

  it("has no duplicate addresses", () => {
    const addresses = Object.values(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS).map((a) => a.toLowerCase());
    expect(new Set(addresses).size).toBe(addresses.length);
  });
});
