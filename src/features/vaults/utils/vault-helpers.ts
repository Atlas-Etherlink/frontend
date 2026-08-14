import type { VaultOpportunity } from "../types";

/**
 * Returns an array of token symbols representing the collateral & market exposures of a vault.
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

  const name = (vault.name ?? "").toLowerCase();
  if (name.includes("3jane")) {
    return ["3jane_usd3", "usdc"];
  }

  const sym = (vault.asset?.symbol ?? "USDC").toUpperCase();
  if (sym.includes("USDC") || sym.includes("USDT") || sym.includes("DAI")) {
    return [sym, "cbBTC", "WETH"];
  }
  if (sym.includes("ETH") || sym.includes("WETH")) {
    return ["WETH", "USDC", "cbBTC"];
  }
  if (sym.includes("BTC") || sym.includes("WBTC")) {
    return ["WBTC", "USDC", "WETH"];
  }
  if (sym.includes("XTZ")) {
    return ["WXTZ", "USDC", "WETH"];
  }
  return [sym];
}

/**
 * Extracts curator metadata and image logo for a vault.
 */
export function getCurator(vault: VaultOpportunity): {
  name: string;
  image?: string | undefined;
} {
  if (vault.curator?.name) {
    return { name: vault.curator.name, image: vault.curator.image ?? undefined };
  }

  const name = vault.name ?? "";
  if (name.includes("3Jane") || name.includes("Clearstar")) {
    return { name: "Clearstar", image: "/curators/clearstar.svg" };
  }
  if (name.includes("Gauntlet")) {
    return { name: "Gauntlet", image: "/curators/gauntlet.svg" };
  }
  if (name.includes("Steakhouse")) {
    return { name: "Steakhouse", image: "/curators/steakhouse.svg" };
  }
  if (name.includes("Re7")) {
    return { name: "Re7 Labs", image: "/curators/re7.svg" };
  }
  if (name.includes("Block Analitica") || name.includes("B.Protocol")) {
    return { name: "B.Protocol", image: "/curators/bprotocol.svg" };
  }
  return { name: "Clearstar", image: "/curators/clearstar.svg" };
}
