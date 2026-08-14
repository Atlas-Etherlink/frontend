/**
 * Resolves local logo asset paths for token symbols and vault aliases.
 */
export function resolveTokenLogoSrc(
  symbol: string,
  vaultName?: string | null
): string {
  const cleanSym = (symbol ?? "").trim().toLowerCase();
  const cleanName = (vaultName ?? "").trim().toLowerCase();

  if (
    cleanName.includes("3jane") ||
    cleanSym.includes("usd3") ||
    cleanSym.includes("3jane")
  ) {
    return "/tokens/3jane_usd3.svg";
  }

  if (cleanSym.includes("eurcv")) return "/tokens/eurcv.svg";
  if (cleanSym.includes("eurc")) return "/tokens/eurc.svg";
  if (cleanSym.includes("usds")) return "/tokens/usds.svg";
  if (cleanSym.includes("usdc")) return "/tokens/usdc.svg";
  if (cleanSym.includes("usdt")) return "/tokens/usdt.svg";
  if (cleanSym.includes("pyusd")) return "/tokens/pyusd.svg";
  if (cleanSym.includes("usde")) return "/tokens/usde.svg";
  if (cleanSym.includes("weth") || cleanSym === "eth") return "/tokens/eth.svg";
  if (cleanSym.includes("wbtc") || cleanSym.includes("cbbtc") || cleanSym === "btc") {
    return cleanSym.includes("cbbtc") ? "/tokens/cbbtc.svg" : "/tokens/wbtc.svg";
  }
  if (cleanSym.includes("cbeth")) return "/tokens/cbeth.svg";
  if (cleanSym.includes("wxtz") || cleanSym === "xtz") return "/tokens/xtz.svg";

  return `/tokens/${cleanSym}.svg`;
}
