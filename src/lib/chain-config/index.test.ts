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

  it("should validate official Morpho EVM contract addresses", () => {
    expect(validateEtherlinkContracts()).toBe(true);
    expect(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.morpho).toMatch(/^0x[a-fA-F0-9]{40}$/);
    expect(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.metaMorphoFactoryV1_1).toMatch(/^0x[a-fA-F0-9]{40}$/);
  });
});
