import type { VaultOpportunity } from "../types";

/**
 * Returns the token symbols a vault is exposed to, from API data only.
 * Returns an empty array when no allocation data exists; never guesses.
 */
export function getVaultExposures(vault: VaultOpportunity): string[] {
  if (vault.exposure && vault.exposure.length > 0) return vault.exposure;

  if (Array.isArray(vault.allocations)) {
    const symbols = new Set<string>();
    for (const item of vault.allocations) {
      if (item && typeof item === "object") {
        const m = (
          item as {
            market?: {
              collateralAsset?: { symbol?: string };
              loanAsset?: { symbol?: string };
            };
          }
        ).market;
        if (m?.collateralAsset?.symbol) symbols.add(m.collateralAsset.symbol);
        if (m?.loanAsset?.symbol) symbols.add(m.loanAsset.symbol);
      }
    }
    if (symbols.size > 0) return Array.from(symbols);
  }

  return [];
}

const CURATOR_LOGOS: Record<string, string> = {
  Clearstar: "/curators/clearstar.svg",
  Gauntlet: "/curators/gauntlet.svg",
  Steakhouse: "/curators/steakhouse.svg",
  "Steakhouse Financial": "/curators/steakhouse.svg",
  "Re7 Labs": "/curators/re7.svg",
  "B.Protocol": "/curators/bprotocol.svg",
};

/**
 * Curator display data from the API. Unknown curators are shown as unavailable,
 * never attributed to a guessed curator.
 */
export function getCurator(vault: VaultOpportunity): {
  name: string;
  image?: string | undefined;
  known: boolean;
} {
  const name = vault.curator?.name?.trim();
  if (name) {
    return { name, image: vault.curator?.image ?? CURATOR_LOGOS[name], known: true };
  }
  return { name: "Unavailable", known: false };
}

/** Catalog data older than this is flagged as stale. */
export const STALE_AFTER_MS = 15 * 60 * 1000;

export type Freshness = "fresh" | "stale" | "unknown";

/** Classifies `fetched_at`. A missing or unparseable timestamp is "unknown", never "fresh". */
export function getFreshness(fetchedAt: string | null | undefined, now: number = Date.now()): Freshness {
  if (!fetchedAt) return "unknown";
  const t = Date.parse(fetchedAt);
  if (Number.isNaN(t)) return "unknown";
  return now - t > STALE_AFTER_MS ? "stale" : "fresh";
}

/** "5m ago" style label, or "Unavailable" when the timestamp is missing or invalid. */
export function formatUpdatedAgo(fetchedAt: string | null | undefined, now: number = Date.now()): string {
  if (!fetchedAt) return "Unavailable";
  const t = Date.parse(fetchedAt);
  if (Number.isNaN(t)) return "Unavailable";
  const mins = Math.max(0, Math.floor((now - t) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
