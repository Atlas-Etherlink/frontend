"use client";

import React, { useEffect } from "react";
import { hydrateNetwork, NETWORK_STORAGE_KEY } from "@/store/network";

/**
 * Applies persisted global state after mount and keeps tabs in sync. It renders its children
 * unchanged, so the server render and the first client render match.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    hydrateNetwork();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === NETWORK_STORAGE_KEY) hydrateNetwork();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return <>{children}</>;
}
