import { getAddress, isAddress, type Address } from "viem";
import { z } from "zod";
import { WEI_PER_MUTEZ } from "./config";

const TEZOS_IMPLICIT_RE = /^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/;

const JsonRpcStringResponseSchema = z.object({
  result: z.string().optional(),
  error: z
    .object({
      message: z.string(),
    })
    .optional(),
});

const MutezBalanceSchema = z.string().regex(/^\d+$/, "Expected unsigned integer mutez balance");
const TezosChainIdSchema = z.string().min(1);

export type FetchLike = typeof fetch;

export function isValidTezosImplicitAddress(value: string): boolean {
  return TEZOS_IMPLICIT_RE.test(value.trim());
}

/**
 * Resolves a Tezos implicit account (`tz1`/`tz2`/`tz3`/`tz4`) to its Tezos X EVM `0x` alias
 * dynamically via the node's `tez_getTezosEthereumAddress` JSON-RPC method.
 * Never derives aliases via a hard-coded formula.
 */
export async function resolveTezosToEvmAlias(
  evmRpcUrl: string,
  tezosAddress: string,
  fetchImpl: FetchLike = fetch,
): Promise<Address> {
  const trimmed = tezosAddress.trim();
  if (!isValidTezosImplicitAddress(trimmed)) {
    throw new Error("Enter a valid Tezos implicit address (tz1, tz2, tz3, or tz4).");
  }

  const response = await fetchImpl(evmRpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tez_getTezosEthereumAddress",
      params: [trimmed],
    }),
  });

  if (!response.ok) {
    throw new Error(`Alias RPC returned HTTP ${response.status}.`);
  }

  const parsed = JsonRpcStringResponseSchema.parse(await response.json());
  if (parsed.error) {
    throw new Error(parsed.error.message);
  }
  if (!parsed.result || !isAddress(parsed.result)) {
    throw new Error("Alias RPC returned an invalid EVM address.");
  }

  return getAddress(parsed.result);
}

/**
 * Resolves a Tezos X EVM `0x` alias back to its originating Tezos account via
 * `tez_getEthereumTezosAddress`.
 */
export async function resolveEvmToTezosAlias(
  evmRpcUrl: string,
  evmAddress: Address,
  fetchImpl: FetchLike = fetch,
): Promise<string> {
  const checksummed = getAddress(evmAddress);
  const response = await fetchImpl(evmRpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tez_getEthereumTezosAddress",
      params: [checksummed],
    }),
  });

  if (!response.ok) {
    throw new Error(`Reverse alias RPC returned HTTP ${response.status}.`);
  }

  const parsed = JsonRpcStringResponseSchema.parse(await response.json());
  if (parsed.error) {
    throw new Error(parsed.error.message);
  }
  if (!parsed.result || parsed.result.length === 0) {
    throw new Error("No Tezos origin address returned for this EVM address.");
  }

  return parsed.result;
}

/**
 * Reads a Tezos implicit account's native XTZ balance (in mutez) from the Michelson RPC.
 */
export async function fetchTezosNativeBalanceMutez(
  michelsonRpcUrl: string,
  tezosAddress: string,
  fetchImpl: FetchLike = fetch,
): Promise<bigint> {
  const trimmed = tezosAddress.trim();
  if (!isValidTezosImplicitAddress(trimmed)) {
    throw new Error("Invalid Tezos implicit address.");
  }

  const base = michelsonRpcUrl.replace(/\/$/, "");
  const response = await fetchImpl(
    `${base}/chains/main/blocks/head/context/contracts/${trimmed}/balance`,
  );
  if (!response.ok) {
    throw new Error(`Michelson RPC returned HTTP ${response.status}.`);
  }

  const raw = MutezBalanceSchema.parse(await response.json());
  return BigInt(raw);
}

/**
 * Verifies the Michelson RPC endpoint matches the expected Tezos chain ID.
 */
export async function verifyTezosChainId(
  michelsonRpcUrl: string,
  expectedChainId: string,
  fetchImpl: FetchLike = fetch,
): Promise<void> {
  const base = michelsonRpcUrl.replace(/\/$/, "");
  const response = await fetchImpl(`${base}/chains/main/chain_id`);
  if (!response.ok) {
    throw new Error(`Michelson RPC chain_id returned HTTP ${response.status}.`);
  }

  const actual = TezosChainIdSchema.parse(await response.json());
  if (actual !== expectedChainId) {
    throw new Error(`Wrong Tezos chain ID: expected ${expectedChainId}, got ${actual}.`);
  }
}

/**
 * Rounds an XTZ wei amount down to whole mutez (multiples of 10^12 wei).
 */
export function roundDownToMutezWei(weiAmount: bigint): bigint {
  if (weiAmount < 0n) {
    throw new Error("Amount must be non-negative.");
  }
  return (weiAmount / WEI_PER_MUTEZ) * WEI_PER_MUTEZ;
}

/**
 * Converts an XTZ wei amount into whole mutez (truncated toward zero).
 */
export function weiToWholeMutez(weiAmount: bigint): bigint {
  if (weiAmount < 0n) {
    throw new Error("Amount must be non-negative.");
  }
  return weiAmount / WEI_PER_MUTEZ;
}
