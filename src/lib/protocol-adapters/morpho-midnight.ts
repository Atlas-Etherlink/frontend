import { z } from "zod";

const MORPHO_API_BASE = "https://api.morpho.org";
const WAD_FLOAT = 1e18;
const SECONDS_PER_YEAR = 365 * 86400;

const bookLevelSchema = z.object({
  tick: z.number(),
  price: z.string(),
  units: z.string(),
  assets: z.string(),
  count: z.number().optional(),
});

const midnightCollateralSchema = z.object({
  token: z.string(),
  lltv: z.string(),
  liquidation_cursor: z.string().nullable().optional(),
  oracle: z.string().nullable().optional(),
});

const midnightMarketSchema = z.object({
  chain_id: z.number().int().positive(),
  market_id: z.string(),
  market_family_id: z.string().nullable().optional(),
  loan_token: z.string(),
  maturity: z.number().int().positive(),
  enter_gate: z.string().optional(),
  liquidator_gate: z.string().optional(),
  total_units: z.string().optional(),
  lend_depth: z.string().optional(),
  borrow_depth: z.string().optional(),
  current_settlement_fee_wad: z.string().nullable().optional(),
  continuous_fee_rate: z.string().nullable().optional(),
  listed: z.boolean().optional(),
  collaterals: z.array(midnightCollateralSchema).default([]),
});

const midnightBookResponseSchema = z.object({
  data: z.object({
    market_id: z.string(),
    chain_id: z.number().int().positive(),
    midnight: z.string(),
    loan_token: z.string(),
    maturity: z.number().int().positive(),
    asks: z.array(bookLevelSchema).default([]),
    bids: z.array(bookLevelSchema).default([]),
  }),
});

const midnightPositionSchema = z.object({
  credit: z.string().optional().default("0"),
  debt: z.string().optional().default("0"),
  collateral: z.string().optional().default("0"),
  position_type: z.string().nullable().optional(),
});

export interface MidnightOrderLevel {
  tick: number;
  priceWad: string;
  impliedFixedApy: number | null;
  units: bigint;
  assets: bigint;
  count: number;
}

export interface MidnightMarketDetail {
  chainId: number;
  marketId: string;
  midnightContract: string | null;
  loanToken: string;
  maturity: number;
  isMatured: boolean;
  daysToMaturity: number;
  enterGate: string;
  isPermissionless: boolean;
  totalUnits: bigint;
  lendDepth: bigint;
  borrowDepth: bigint;
  settlementFeeRatio: number | null;
  asks: MidnightOrderLevel[];
  bids: MidnightOrderLevel[];
  bestFixedApy: number | null;
  collaterals: ReadonlyArray<{
    token: string;
    lltvRatio: number;
    oracle: string | null;
  }>;
}

export interface MidnightUserPosition {
  creditUnits: bigint;
  debtUnits: bigint;
  collateralAmount: bigint;
  positionType: string | null;
}

export function computeMidnightFixedApy(priceWad: string, maturity: number, nowSec = Math.floor(Date.now() / 1000)): number | null {
  const remaining = maturity - nowSec;
  if (remaining <= 0) return null;
  const priceNum = Number(priceWad) / WAD_FLOAT;
  if (!Number.isFinite(priceNum) || priceNum <= 0 || priceNum >= 1) return null;
  const periodReturn = 1 / priceNum - 1;
  const annualized = periodReturn * (SECONDS_PER_YEAR / remaining);
  if (annualized < 0 || annualized > 5) return null;
  return annualized;
}

/**
 * Isolated Morpho Midnight fixed-rate, fixed-term market adapter.
 * Never treats a Midnight market as an ERC-4626 share vault: Midnight settles zero-coupon
 * credit units due 1:1 in the loan token at `maturity` against a tick-based orderbook.
 */
export async function fetchMidnightMarketDetail(chainId: number, marketId: string): Promise<MidnightMarketDetail> {
  const id = marketId.toLowerCase();
  const [mktRes, bookRes] = await Promise.all([
    fetch(`${MORPHO_API_BASE}/v0/midnight/markets/${id}`),
    fetch(`${MORPHO_API_BASE}/v0/midnight/books/${id}?depth=10`).catch(() => null),
  ]);

  if (!mktRes.ok) {
    throw new Error(`Morpho Midnight API returned ${mktRes.status} for market ${id}`);
  }

  const rawBody = (await mktRes.json()) as unknown;
  const unwrapped =
    typeof rawBody === "object" && rawBody !== null && "data" in rawBody
      ? (rawBody as { data: unknown }).data
      : rawBody;
  const mkt = midnightMarketSchema.parse(unwrapped);
  if (mkt.chain_id !== chainId) {
    throw new Error(`Midnight market ${id} is on chain ${mkt.chain_id}, not ${chainId}`);
  }

  const bookParsed = bookRes && bookRes.ok ? midnightBookResponseSchema.safeParse(await bookRes.json()) : null;
  const nowSec = Math.floor(Date.now() / 1000);
  const mapLevel = (lvl: z.infer<typeof bookLevelSchema>): MidnightOrderLevel => ({
    tick: lvl.tick,
    priceWad: lvl.price,
    impliedFixedApy: computeMidnightFixedApy(lvl.price, mkt.maturity, nowSec),
    units: BigInt(lvl.units),
    assets: BigInt(lvl.assets),
    count: lvl.count ?? 1,
  });

  const asks = bookParsed && bookParsed.success ? bookParsed.data.data.asks.map(mapLevel) : [];
  const bids = bookParsed && bookParsed.success ? bookParsed.data.data.bids.map(mapLevel) : [];
  const bestFixedApy = asks[0]?.impliedFixedApy ?? bids[0]?.impliedFixedApy ?? null;
  const zero = "0x0000000000000000000000000000000000000000";
  const enterGate = (mkt.enter_gate ?? zero).toLowerCase();

  return {
    chainId: mkt.chain_id,
    marketId: mkt.market_id.toLowerCase(),
    midnightContract: bookParsed && bookParsed.success ? bookParsed.data.data.midnight : null,
    loanToken: mkt.loan_token,
    maturity: mkt.maturity,
    isMatured: mkt.maturity <= nowSec,
    daysToMaturity: Math.max(0, Math.ceil((mkt.maturity - nowSec) / 86400)),
    enterGate,
    isPermissionless: enterGate === zero,
    totalUnits: BigInt(mkt.total_units ?? "0"),
    lendDepth: BigInt(mkt.lend_depth ?? "0"),
    borrowDepth: BigInt(mkt.borrow_depth ?? "0"),
    settlementFeeRatio: mkt.current_settlement_fee_wad ? Number(mkt.current_settlement_fee_wad) / WAD_FLOAT : 0,
    asks,
    bids,
    bestFixedApy,
    collaterals: mkt.collaterals.map((c) => ({
      token: c.token,
      lltvRatio: Number(c.lltv) / WAD_FLOAT,
      oracle: c.oracle ?? null,
    })),
  };
}

export async function fetchMidnightUserPosition(marketId: string, account: string): Promise<MidnightUserPosition> {
  const res = await fetch(`${MORPHO_API_BASE}/v0/midnight/markets/${marketId.toLowerCase()}/users/${account.toLowerCase()}/position`);
  if (res.status === 404) {
    return { creditUnits: 0n, debtUnits: 0n, collateralAmount: 0n, positionType: null };
  }
  if (!res.ok) {
    throw new Error(`Midnight position read returned ${res.status}`);
  }
  const rawBody = (await res.json()) as unknown;
  const unwrapped =
    typeof rawBody === "object" && rawBody !== null && "data" in rawBody
      ? (rawBody as { data: unknown }).data
      : rawBody;
  const parsed = midnightPositionSchema.parse(unwrapped ?? {});
  return {
    creditUnits: BigInt(parsed.credit),
    debtUnits: BigInt(parsed.debt),
    collateralAmount: BigInt(parsed.collateral),
    positionType: parsed.position_type ?? null,
  };
}

export const morphoMidnightAdapter = {
  kind: "morpho_midnight" as const,
  fetchDetail: fetchMidnightMarketDetail,
  fetchUserPosition: fetchMidnightUserPosition,
  computeFixedApy: computeMidnightFixedApy,
};
