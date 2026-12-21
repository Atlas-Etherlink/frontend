"use client";

import type { Address } from "viem";
import type { AtlasNetwork, NetworkId } from "@/lib/chain-config/networks";
import { isValidTezosImplicitAddress, resolveTezosToEvmAlias } from "@/lib/tezos";
import { createStore, useStore } from "./createStore";

export type TezosAccountStatus = "idle" | "resolving" | "connected" | "error";

export interface TezosAccountState {
  tezosAddress: string | null;
  evmAlias: Address | null;
  networkId: NetworkId | null;
  status: TezosAccountStatus;
  error: string | null;
}

export const INITIAL_TEZOS_ACCOUNT_STATE: TezosAccountState = {
  tezosAddress: null,
  evmAlias: null,
  networkId: null,
  status: "idle",
  error: null,
};

export const tezosAccountStore = createStore<TezosAccountState>(INITIAL_TEZOS_ACCOUNT_STATE);

export async function linkTezosAccount(
  tezosAddress: string,
  network: AtlasNetwork,
): Promise<{ tezosAddress: string; evmAlias: Address }> {
  const trimmed = tezosAddress.trim();
  if (!isValidTezosImplicitAddress(trimmed)) {
    const message = "Enter a valid Tezos implicit address (tz1, tz2, tz3, or tz4).";
    tezosAccountStore.setState({ status: "error", error: message });
    throw new Error(message);
  }

  tezosAccountStore.setState({
    tezosAddress: trimmed,
    evmAlias: null,
    networkId: network.id,
    status: "resolving",
    error: null,
  });

  try {
    const evmRpcUrl = network.chain.rpcUrls.default.http[0];
    if (!evmRpcUrl) {
      throw new Error(`No EVM RPC configured for ${network.label}.`);
    }
    const evmAlias = await resolveTezosToEvmAlias(evmRpcUrl, trimmed);
    tezosAccountStore.setState({
      tezosAddress: trimmed,
      evmAlias,
      networkId: network.id,
      status: "connected",
      error: null,
    });
    return { tezosAddress: trimmed, evmAlias };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not resolve Tezos alias via RPC.";
    tezosAccountStore.setState({
      evmAlias: null,
      status: "error",
      error: message,
    });
    throw err;
  }
}

export function disconnectTezosAccount(): void {
  tezosAccountStore.setState(INITIAL_TEZOS_ACCOUNT_STATE);
}

export function useTezosAccount(): TezosAccountState {
  return useStore(tezosAccountStore, (s) => s);
}
