import { formatUnits } from "viem";

/**
 * Token amount from a bigint, formatted only at the UI edge.
 * Compact by default ("3.02M USDC"). Returns "Unavailable" when decimals are unknown.
 */
export function formatTokenAmount(
  amount: bigint,
  decimals: number | null,
  symbol: string | null,
  options: { compact?: boolean } = {},
): string {
  if (decimals === null) return "Unavailable";
  const { compact = true } = options;
  const value = Number(formatUnits(amount, decimals));
  const text = new Intl.NumberFormat("en-US", {
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: 2,
  }).format(value);
  return symbol ? `${text} ${symbol}` : text;
}

/** Fraction (0.915) to a percentage ("91.5%"). */
export function formatPercent(fraction: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits }).format(fraction);
}

/** Seconds to a short human duration: "0 (instant)", "1 day", "3 days 4 h". */
export function formatDuration(seconds: bigint): string {
  if (seconds === 0n) return "None (changes apply instantly)";
  const s = Number(seconds);
  const days = Math.floor(s / 86_400);
  const hours = Math.floor((s % 86_400) / 3_600);
  const minutes = Math.floor((s % 3_600) / 60);
  const parts = [
    days ? `${days} ${days === 1 ? "day" : "days"}` : "",
    hours ? `${hours} h` : "",
    !days && minutes ? `${minutes} min` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : `${s} s`;
}

/** Unix seconds to a UTC date-time string. Rendered client-side only. */
export function formatUnixTime(seconds: bigint): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(Number(seconds) * 1000)) + " UTC";
}
