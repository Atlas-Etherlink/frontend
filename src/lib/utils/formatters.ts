/**
 * Centralized formatting utilities for Atlas Frontend
 */

/**
 * Formats a numeric USD value into a compact currency string (e.g. $1.25M, $500.00).
 */
export function formatPillUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "$0.00";
  // Compact notation drops trailing zeros on some ICU versions ("$500" vs "$500.00"),
  // so values below 1,000 use the standard format for a stable two-decimal result.
  if (Math.abs(value) < 1000) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Like formatPillUsd, but a missing value reads "Unavailable" instead of "$0.00",
 * so absent data is never shown as zero.
 */
export function formatUsdOrUnavailable(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "Unavailable";
  return formatPillUsd(value);
}

/**
 * Formats a standard currency value in USD with fixed decimals.
 */
export function formatCurrency(
  value: number | null | undefined,
  decimals: number = 2
): string {
  if (value === null || value === undefined || isNaN(value)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formats a token balance / amount with appropriate SI magnitude suffix (K, M, B).
 */
export function formatNativeAmount(
  usdValue: number | null | undefined,
  symbol: string
): string {
  if (usdValue === null || usdValue === undefined || isNaN(usdValue)) return "—";
  if (usdValue === 0) return `0.00 ${symbol}`;

  if (usdValue >= 1_000_000_000) {
    return `${(usdValue / 1_000_000_000).toFixed(2)}B ${symbol}`;
  }
  if (usdValue >= 1_000_000) {
    return `${(usdValue / 1_000_000).toFixed(2)}M ${symbol}`;
  }
  if (usdValue >= 1_000) {
    return `${(usdValue / 1_000).toFixed(2)}K ${symbol}`;
  }
  return `${usdValue.toFixed(2)} ${symbol}`;
}

/**
 * Formats a decimal number into percentage string (e.g. 0.045 -> 4.50%).
 */
export function formatApy(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Truncates an Ethereum / EVM address into 0x1234…abcd format.
 */
export function shortAddress(address: string, startChars: number = 6, endChars: number = 4): string {
  if (!address) return "";
  if (address.length <= startChars + endChars) return address;
  return `${address.slice(0, startChars)}…${address.slice(-endChars)}`;
}
