import { z } from "zod";

const nullableNumber = z.number().nullable();

const nullToUndef = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === null ? undefined : v), schema);

export const assetSchema = z
  .object({
    symbol: z.string(),
    address: nullToUndef(z.string().optional()),
    decimals: nullToUndef(z.number().int().nonnegative().optional()),
  })
  .nullable();

export const rewardSchema = z.object({
  supplyApr: nullToUndef(z.number().optional()),
  asset: nullToUndef(
    z
      .object({
        symbol: nullToUndef(z.string().optional()),
        address: nullToUndef(z.string().optional()),
      })
      .optional(),
  ),
});

export const metricsSchema = z.object({
  native_apy: nullableNumber.optional(),
  net_apy: nullableNumber.optional(),
  rewards_apr: nullableNumber.optional(),
  has_rewards: z.boolean().optional(),
  tvl_usd: nullableNumber.optional(),
  liquidity_usd: nullableNumber.optional(),
  total_assets_tokens: nullableNumber.optional(),
  liquidity_tokens: nullableNumber.optional(),
  idle_assets_usd: nullableNumber.optional(),
  performance_fee: nullableNumber.optional(),
  management_fee: nullableNumber.optional(),
  has_midnight_adapter: z.boolean().optional(),
  quality_score: nullableNumber.optional(),
  quality_rank: nullableNumber.optional(),
  rewards: z.array(rewardSchema).optional(),
});

export const curatorSchema = z
  .object({
    name: z.string().optional(),
    image: z.string().nullable().optional(),
  })
  .nullable();

export const riskTierSchema = z.enum(["standard", "elevated", "high"]);
export const featureFlagSchema = z.enum(["display", "deposit", "withdraw"]);
export const vaultVersionSchema = z.enum(["v1", "v1.1", "v2", "midnight"]);

export const reviewSchema = z.object({
  status: z.literal("approved"),
  reviewer: z.string(),
  reviewed_at: z.string(),
  rationale_path: z.string(),
});

export const verificationSchema = z.object({
  status: z.literal("verified"),
  block_number: z.number().int().nonnegative(),
  block_hash: z.string(),
  checked_at: z.string(),
});

export const executionModeSchema = z.enum(["cross_chain_intent", "direct_target_chain", "midnight_action_api"]);

export const midnightCollateralItemSchema = z.object({
  token: z.string(),
  symbol: z.string().optional(),
  decimals: z.number().nullable().optional(),
  lltv: z.string().nullable().optional(),
  lltv_ratio: z.number().nullable().optional(),
  oracle: z.string().nullable().optional(),
});

export const vaultSchema = z.object({
  chain_id: z.number().int().positive(),
  vault_address: z.string(),
  version: vaultVersionSchema,
  protocol: z.enum(["morpho", "morpho_midnight"]).nullable().optional(),
  position_kind: z.enum(["erc4626_vault", "fixed_term_market"]).nullable().optional(),
  market_id: z.string().nullable().optional(),
  midnight_contract: z.string().nullable().optional(),
  maturity: z.number().int().positive().nullable().optional(),
  collaterals: z.array(midnightCollateralItemSchema).nullable().optional(),
  orderbook: z.record(z.string(), z.unknown()).nullable().optional(),
  execution_modes: z.array(executionModeSchema).nullable().optional(),
  requires_unreviewed_ack: z.boolean().nullable().optional(),
  policy_version: z.string().nullable().optional(),
  review_status: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  symbol: z.string().nullable().optional(),
  asset: assetSchema.optional(),
  metrics: metricsSchema,
  curator: curatorSchema.optional(),
  chain_network: z.string().nullable().optional(),
  exposure: nullToUndef(z.array(z.string()).optional()),
  // The approved registry returns an array; the Morpho API catalog returns `{ items: [...] }`.
  allocations: z
    .union([
      z.array(z.unknown()),
      z.object({ items: z.array(z.unknown()) }).transform((value) => value.items),
      z.null().transform(() => []),
    ])
    .optional(),
  fetched_at: z.string().nullable().optional(),
  eligible_for_review: z.boolean(),
  // Approved-registry fields (backend#1). Absent on read-only cross-chain rows.
  risk_tier: riskTierSchema.optional(),
  risk_warnings: z.array(z.string()).optional(),
  feature_flags: z.array(featureFlagSchema).optional(),
  depositable_from_tezos_x: z.boolean().optional(),
  review: reviewSchema.optional(),
  verification: verificationSchema.optional(),
});

export const vaultsEnvelopeSchema = z.object({
  schema: z.literal("atlas.vaults.v1"),
  items: z.array(vaultSchema),
  policy_notice: z.string(),
});

export const opportunitySchema = vaultSchema.extend({
  depositable_from_tezos_x: z.literal(false),
});

export const opportunitiesEnvelopeSchema = z.object({
  schema: z.literal("atlas.opportunities.v1"),
  items: z.array(opportunitySchema),
  policy_notice: z.string(),
});

export type AssetInfo = z.infer<typeof assetSchema>;
export type RewardInfo = z.infer<typeof rewardSchema>;
export type VaultMetrics = z.infer<typeof metricsSchema>;
export type CuratorInfo = z.infer<typeof curatorSchema>;
export type VaultOpportunity = z.infer<typeof vaultSchema>;
export type VaultsEnvelope = z.infer<typeof vaultsEnvelopeSchema>;
export type RiskTier = z.infer<typeof riskTierSchema>;
export type VaultVersion = z.infer<typeof vaultVersionSchema>;
export type PoolVersionFilter = "" | "v1.1" | "v2" | "midnight";
export type OpportunitiesEnvelope = z.infer<typeof opportunitiesEnvelopeSchema>;

export type SortKey = "vault" | "deposits" | "liquidity" | "curator" | "apy";
export type SortDirection = "asc" | "desc";
