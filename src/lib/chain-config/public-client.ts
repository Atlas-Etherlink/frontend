import { createPublicClient, http, type PublicClient } from "viem";
import { etherlinkMainnet } from "./etherlink";

let mainnetClient: PublicClient | null = null;

/** Shared read client for Tezos X mainnet (42793). Other networks never fall back to it. */
export function getMainnetClient(): PublicClient {
  mainnetClient ??= createPublicClient({ chain: etherlinkMainnet, transport: http(), batch: { multicall: false } });
  return mainnetClient;
}
