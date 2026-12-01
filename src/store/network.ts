"use client";

import {
  DEFAULT_NETWORK_ID,
  NETWORKS,
  isNetworkId,
  type AtlasNetwork,
  type NetworkId,
} from "@/lib/chain-config/networks";
import { createStore, useStore } from "./createStore";

export const NETWORK_STORAGE_KEY = "atlas.network";

export const networkStore = createStore<{ networkId: NetworkId }>({ networkId: DEFAULT_NETWORK_ID });

function readStored(): NetworkId {
  try {
    const value = window.localStorage.getItem(NETWORK_STORAGE_KEY);
    return isNetworkId(value) ? value : DEFAULT_NETWORK_ID;
  } catch {
    return DEFAULT_NETWORK_ID;
  }
}

/** Apply the stored choice. Called after mount, so the server and first client render both use the default. */
export function hydrateNetwork(): void {
  networkStore.setState({ networkId: readStored() });
}

export function setNetwork(id: NetworkId): void {
  try {
    window.localStorage.setItem(NETWORK_STORAGE_KEY, id);
  } catch {
    // Storage can be blocked. The switch still applies for this page view.
  }
  networkStore.setState({ networkId: id });
}

export function useNetwork(): { network: AtlasNetwork; setNetwork: (id: NetworkId) => void } {
  const networkId = useStore(networkStore, (s) => s.networkId);
  return { network: NETWORKS[networkId], setNetwork };
}
