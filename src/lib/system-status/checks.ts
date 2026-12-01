import type { AppStatusState, Health } from "@/store/app";

/** A block older than this means the RPC is behind or the chain has stalled. */
export const CHAIN_STALE_AFTER_SECONDS = 60;
export const STATUS_POLL_INTERVAL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 8_000;

/** Reads the latest block from an EVM RPC and compares its timestamp to the clock. */
export async function checkChainRpc(rpcUrl: string, nowMs: number = Date.now()): Promise<Health> {
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "eth_getBlockByNumber", params: ["latest", false], id: 1 }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) return "delayed";
    const body: unknown = await response.json();
    const timestamp = (body as { result?: { timestamp?: unknown } } | null)?.result?.timestamp;
    if (typeof timestamp !== "string" || !/^0x[0-9a-f]+$/i.test(timestamp)) return "delayed";
    const ageSeconds = nowMs / 1000 - parseInt(timestamp, 16);
    return ageSeconds > CHAIN_STALE_AFTER_SECONDS ? "delayed" : "good";
  } catch {
    return "delayed";
  }
}

/** The Atlas catalog API, via the same-origin proxy the vault tables use. */
export async function checkAtlasApi(): Promise<Health> {
  try {
    const response = await fetch("/api/vaults?limit=1", {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return response.ok ? "good" : "delayed";
  } catch {
    return "delayed";
  }
}

export type OverallTone = "checking" | "good" | "partial" | "down";

/** Rolls the applicable checks up to one label. "na" checks are ignored. */
export function summarizeStatus(status: Pick<AppStatusState, "chain" | "api">): { label: string; tone: OverallTone } {
  const applicable = [status.chain, status.api].filter((h) => h !== "na");
  if (applicable.length > 0 && applicable.every((h) => h === "delayed")) {
    return { label: "Everything delayed", tone: "down" };
  }
  if (applicable.some((h) => h === "delayed")) return { label: "Systems delayed", tone: "partial" };
  if (applicable.some((h) => h === "checking")) return { label: "Checking…", tone: "checking" };
  return { label: "Stable", tone: "good" };
}
