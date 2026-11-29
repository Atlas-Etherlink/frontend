"use client";

import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import {
  DEFAULT_NETWORK_ID,
  NETWORKS,
  isNetworkId,
  type AtlasNetwork,
  type NetworkId,
} from "@/lib/chain-config/networks";

export const NETWORK_STORAGE_KEY = "atlas.network";

const listeners = new Set<() => void>();

function readStored(): NetworkId {
  try {
    const value = window.localStorage.getItem(NETWORK_STORAGE_KEY);
    return isNetworkId(value) ? value : DEFAULT_NETWORK_ID;
  } catch {
    return DEFAULT_NETWORK_ID;
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

interface NetworkContextValue {
  network: AtlasNetwork;
  setNetwork: (id: NetworkId) => void;
}

// Without a provider (tests, isolated components) the app behaves as mainnet.
const NetworkContext = createContext<NetworkContextValue>({
  network: NETWORKS[DEFAULT_NETWORK_ID],
  setNetwork: () => {},
});

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  // The server snapshot is always the default, so hydration matches. The stored choice applies after.
  const id = useSyncExternalStore(subscribe, readStored, () => DEFAULT_NETWORK_ID);

  const setNetwork = useCallback((next: NetworkId) => {
    try {
      window.localStorage.setItem(NETWORK_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked. The switch still applies for this page view through the listeners below.
    }
    listeners.forEach((listener) => listener());
  }, []);

  const value = useMemo(() => ({ network: NETWORKS[id], setNetwork }), [id, setNetwork]);
  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
}

export function useNetwork(): NetworkContextValue {
  return useContext(NetworkContext);
}
