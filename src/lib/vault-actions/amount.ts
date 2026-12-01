import { parseUnits } from "viem";

export type AmountParseResult =
  | { ok: true; value: bigint }
  | { ok: false; reason: "empty" | "invalid" | "too-many-decimals" | "zero" };

/**
 * Parses what the user typed into base units. Never rounds: more decimals than the token has
 * is an error, not a silent truncation.
 */
export function parseAmountInput(input: string, decimals: number): AmountParseResult {
  const raw = input.trim();
  if (raw === "") return { ok: false, reason: "empty" };
  if (!/^\d*\.?\d*$/.test(raw) || raw === ".") return { ok: false, reason: "invalid" };

  const [whole = "", fraction = ""] = raw.split(".");
  if (fraction.length > decimals) return { ok: false, reason: "too-many-decimals" };

  const normalized = `${whole === "" ? "0" : whole}${fraction === "" ? "" : `.${fraction}`}`;
  const value = parseUnits(normalized, decimals);
  if (value === 0n) return { ok: false, reason: "zero" };
  return { ok: true, value };
}

export const AMOUNT_REASON_TEXT: Record<Exclude<AmountParseResult, { ok: true }>["reason"], string> = {
  empty: "Enter an amount.",
  invalid: "Enter a number, like 100 or 12.5.",
  "too-many-decimals": "Too many decimal places for this token.",
  zero: "Enter an amount above zero.",
};
