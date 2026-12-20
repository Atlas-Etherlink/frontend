/**
 * Resolves local logo asset paths for token symbols, collaterals, and vault aliases.
 * All icons live in `public/tokens/`.
 */
export function normalizeTokenSlug(symbol: string): string {
  return (symbol ?? "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}

export function resolveTokenLogoSrc(
  symbol: string,
  vaultName?: string | null
): string {
  const cleanSym = (symbol ?? "").trim().toLowerCase();
  const cleanName = (vaultName ?? "").trim().toLowerCase();

  // Vault alias overrides (e.g. 3Jane Ecosystem Vault)
  if (
    cleanName.includes("3jane") ||
    cleanSym === "usd3" ||
    cleanSym.includes("3jane")
  ) {
    return "/tokens/3jane_usd3.svg";
  }

  // Exact match for derivative/collateral symbols
  if (cleanSym === "usd3l") return "/tokens/usd3l.svg";
  if (cleanSym.startsWith("pt-usd3")) return "/tokens/pt-usd3.svg";
  if (cleanSym.startsWith("pt-reusd")) return "/tokens/reusd.svg";
  if (cleanSym.startsWith("pt-fxsave")) return "/tokens/fxsave.svg";
  if (cleanSym.startsWith("pt-strusd")) return "/tokens/strusd.svg";
  if (cleanSym.startsWith("pt-trusd")) return "/tokens/etrusd.svg";
  if (cleanSym.startsWith("pt-apxusd")) return "/tokens/apyusd.svg";
  if (cleanSym.startsWith("pt-apyusd")) return "/tokens/apyusd.svg";
  if (cleanSym.startsWith("pt-usdat")) return "/tokens/susdat.svg";
  if (cleanSym.startsWith("pt-mhyper")) return "/tokens/mhyper.svg";

  // Stablecoins & wrapped majors (exact/priority order to avoid substring collisions)
  if (cleanSym === "syrupusdc") return "/tokens/syrupusdc.svg";
  if (cleanSym === "savusd") return "/tokens/savusd.svg";
  if (cleanSym === "susds") return "/tokens/susds.svg";
  if (cleanSym === "stusds") return "/tokens/stusds.svg";
  if (cleanSym === "susdai") return "/tokens/susdai.svg";
  if (cleanSym === "susdat") return "/tokens/susdat.svg";
  if (cleanSym === "syzusd") return "/tokens/syzusd.svg";
  if (cleanSym === "reusd") return "/tokens/reusd.svg";
  if (cleanSym === "frxusd") return "/tokens/frxusd.svg";
  if (cleanSym === "ausd") return "/tokens/ausd.svg";
  if (cleanSym === "yousd") return "/tokens/yousd.svg";
  if (cleanSym === "pyusd") return "/tokens/pyusd.svg";
  if (cleanSym === "usde") return "/tokens/usde.svg";
  if (cleanSym === "eurcv") return "/tokens/eurcv.svg";
  if (cleanSym === "eurc") return "/tokens/eurc.svg";
  if (cleanSym === "usds") return "/tokens/usds.svg";
  if (cleanSym === "usdc") return "/tokens/usdc.svg";
  if (cleanSym === "usdt") return "/tokens/usdt.svg";

  // ETH / BTC LSTs & wrappers
  if (cleanSym === "wsteth") return "/tokens/wsteth.svg";
  if (cleanSym === "weeth") return "/tokens/weeth.svg";
  if (cleanSym === "cbeth") return "/tokens/cbeth.svg";
  if (cleanSym === "reth") return "/tokens/reth.svg";
  if (cleanSym === "steth") return "/tokens/steth.svg";
  if (cleanSym === "lseth") return "/tokens/lseth.svg";
  if (cleanSym === "weth" || cleanSym === "eth") return "/tokens/eth.svg";
  if (cleanSym === "cbbtc") return "/tokens/cbbtc.svg";
  if (cleanSym === "wbtc" || cleanSym === "btc") return "/tokens/wbtc.svg";
  if (cleanSym === "lbtc") return "/tokens/lbtc.svg";

  // Tezos X / RWA collaterals
  if (cleanSym === "wxtz" || cleanSym === "xtz") return "/tokens/xtz.svg";
  if (cleanSym === "mbasis") return "/tokens/mbasis.svg";
  if (cleanSym === "mtbill") return "/tokens/mtbill.svg";
  if (cleanSym === "mmev") return "/tokens/mmev.svg";
  if (cleanSym === "xu3o8") return "/tokens/xu3o8.svg";

  // Fallback to normalized slug under /tokens/
  const slug = normalizeTokenSlug(cleanSym);
  if (slug.includes("usdc")) return "/tokens/usdc.svg";
  if (slug.includes("usdt")) return "/tokens/usdt.svg";
  if (slug.includes("weth")) return "/tokens/eth.svg";
  return `/tokens/${slug}.svg`;
}

export function resolveMorphoCdnLogoSrc(symbol: string): string {
  const slug = normalizeTokenSlug(symbol);
  return `https://cdn.morpho.org/assets/logos/${slug}.svg`;
}
