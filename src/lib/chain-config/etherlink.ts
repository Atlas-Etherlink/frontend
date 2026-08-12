import { defineChain } from "viem";

export const etherlinkMainnet = defineChain({
  id: 42793,
  name: "Etherlink Mainnet",
  nativeCurrency: {
    name: "Tezos",
    symbol: "XTZ",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://node.mainnet.etherlink.com"],
    },
  },
  blockExplorers: {
    default: {
      name: "Etherlink Explorer",
      url: "https://explorer.etherlink.com",
    },
  },
  testnet: false,
});
