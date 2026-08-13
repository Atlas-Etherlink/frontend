import { z } from "zod";

const nullableNumber = z.number().nullable();

const vaultSchema = z.object({
  chain_id: z.number(),
  vault_address: z.string(),
  version: z.enum(["v2", "v1.1"]),
  name: z.string().nullable(),
  symbol: z.string().nullable(),
  asset: z.object({
    address: z.string().optional(),
    symbol: z.string().optional(),
    decimals: z.number().optional(),
  }).nullable(),
  metrics: z.object({
    native_apy: nullableNumber,
    tvl_usd: nullableNumber,
    liquidity_usd: nullableNumber,
    net_apy: nullableNumber.optional(),
    rewards_apr: nullableNumber.optional(),
    has_rewards: z.boolean().optional(),
    rewards: z.array(z.object({
      supplyApr: z.number().optional(),
      asset: z.object({
        symbol: z.string().optional(),
        address: z.string().optional(),
      }).optional(),
    })).optional(),
  }),
  fetched_at: z.string().datetime().nullable(),
  eligible_for_review: z.boolean(),
  chain_network: z.string().optional().nullable(),
  curator: z.object({
    name: z.string().optional(),
    image: z.string().optional(),
  }).optional().nullable(),
  exposure: z.array(z.string()).optional(),
  allocations: z.any().optional(),
});

const vaultResponseSchema = z.object({
  schema: z.literal("atlas.vaults.v1"),
  items: z.array(vaultSchema),
  policy_notice: z.string(),
});

export type VaultOpportunity = z.infer<typeof vaultSchema>;

const apiBaseUrl = process.env.NEXT_PUBLIC_ATLAS_API_URL ?? "http://127.0.0.1:8001";

export async function getVaultOpportunities(): Promise<z.infer<typeof vaultResponseSchema>> {
  const response = await fetch(`${apiBaseUrl}/v1/vaults?limit=100`);
  if (!response.ok) {
    throw new Error("Vault opportunities are currently unavailable.");
  }

  return vaultResponseSchema.parse(await response.json());
}
