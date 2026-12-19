import { createPublicClient, http, type PublicClient } from "viem";
import { getExecutionChain } from "./chains";
import { etherlinkMainnet } from "./etherlink";

const clientsByChain = new Map<number, PublicClient>();

/** Shared read client for Tezos X mainnet (42793). Other networks never fall back to it. */
export function getMainnetClient(): PublicClient {
  return getPublicClientForChain(etherlinkMainnet.id);
}

/**
 * Isolated public read client for an explicitly supported execution chain (42793, 8453, 1).
 * Throws for unsupported chains — never silently falls back to another chain.
 */
export function getPublicClientForChain(chainId: number): PublicClient {
  const existing = clientsByChain.get(chainId);
  if (existing) return existing;
  const chain = getExecutionChain(chainId);
  if (!chain) {
    throw new Error(`Unsupported execution chain ID: ${chainId}`);
  }
  const client = createPublicClient({
    chain,
    transport: http(),
    batch: { multicall: false },
  });
  clientsByChain.set(chainId, client);
  return client;
}
