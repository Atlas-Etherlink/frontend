export { etherlinkMainnet } from "./etherlink";

export const ETHERLINK_CHAIN_ID = 42793;
export const ETHERLINK_MAINNET_ID = 42793;
export const ETHERLINK_RPC_URL = "https://node.mainnet.etherlink.com";
export const ETHERLINK_EXPLORER_URL = "https://explorer.etherlink.com";

export const OFFICIAL_MORPHO_ETHERLINK_CONTRACTS = {
  morpho: "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb",
  metaMorphoFactoryV1_1: "0xA92A97F6F1651B3BDB46CECD6035B108E20630D7",
};

export function validateEtherlinkContracts(): boolean {
  const addressRegex = /^0x[a-fA-F0-9]{40}$/;
  return (
    addressRegex.test(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.morpho) &&
    addressRegex.test(OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.metaMorphoFactoryV1_1)
  );
}
