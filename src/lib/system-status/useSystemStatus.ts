"use client";

import { useEffect } from "react";
import { appStore, resetAppStatus } from "@/store/app";
import { useNetwork } from "@/store/network";
import { checkAtlasApi, checkChainRpc, STATUS_POLL_INTERVAL_MS } from "./checks";

/**
 * Polls the selected network and the Atlas API and writes the result to the app store.
 * Mount once (in the footer). Results that arrive after a network switch are discarded.
 */
export function useSystemStatus(): void {
  const { network } = useNetwork();
  const rpcUrl = network.chain.rpcUrls.default.http[0];
  const usesApi = network.hasApprovedVaults;

  useEffect(() => {
    let cancelled = false;
    resetAppStatus();
    if (!usesApi) appStore.setState({ api: "na" });

    const run = async () => {
      const [chain, api] = await Promise.all([
        rpcUrl ? checkChainRpc(rpcUrl) : Promise.resolve("delayed" as const),
        usesApi ? checkAtlasApi() : Promise.resolve("na" as const),
      ]);
      if (!cancelled) appStore.setState({ chain, api, checkedAt: Date.now() });
    };

    void run();
    const timer = setInterval(run, STATUS_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [rpcUrl, usesApi]);
}
