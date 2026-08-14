import { z } from "zod";

const nullableNumber = z.number().nullable();

export const assetSchema = z.object({
  symbol: z.string(),
  address: z.string().optional(),
  decimals: z.number().int().nonnegative().optional(),
}).nullable();

export const rewardSchema = z.object({
  supplyApr: z.number().optional(),
  asset: z
    .object({
      symbol: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
});

export const metricsSchema = z.object({
  native_apy: nullableNumber.optional(),
  net_apy: nullableNumber.optional(),
  rewards_apr: nullableNumber.optional(),
  has_rewards: z.boolean().optional(),
  tvl_usd: nullableNumber.optional(),
  liquidity_usd: nullableNumber.optional(),
  rewards: z.array(rewardSchema).optional(),
});

export const curatorSchema = z
  .object({
    name: z.string().optional(),
    image: z.string().nullable().optional(),
  })
  .nullable();

export const vaultSchema = z.object({
  chain_id: z.number().int().positive(),
  vault_address: z.string(),
  version: z.enum(["v1", "v1.1", "v2"]),
  name: z.string().nullable().optional(),
  symbol: z.string().nullable().optional(),
  asset: assetSchema.optional(),
  metrics: metricsSchema,
  curator: curatorSchema.optional(),
  chain_network: z.string().nullable().optional(),
  exposure: z.array(z.string()).optional(),
  allocations: z.array(z.unknown()).optional(),
  fetched_at: z.string().nullable().optional(),
  eligible_for_review: z.boolean(),
});

export const vaultsEnvelopeSchema = z.object({
  schema: z.literal("atlas.vaults.v1"),
  items: z.array(vaultSchema),
  policy_notice: z.string(),
});

export type AssetInfo = z.infer<typeof assetSchema>;
export type RewardInfo = z.infer<typeof rewardSchema>;
export type VaultMetrics = z.infer<typeof metricsSchema>;
export type CuratorInfo = z.infer<typeof curatorSchema>;
export type VaultOpportunity = z.infer<typeof vaultSchema>;
export type VaultsEnvelope = z.infer<typeof vaultsEnvelopeSchema>;

export type SortKey = "vault" | "deposits" | "liquidity" | "curator" | "apy";
export type SortDirection = "asc" | "desc";
