import { z } from "zod";
import {
  opportunitiesEnvelopeSchema,
  opportunitySchema,
  vaultsEnvelopeSchema,
  type OpportunitiesEnvelope,
  type VaultOpportunity,
  type VaultsEnvelope,
} from "../types";

export const vaultAnalyticsPointSchema = z.object({
  t: z.number(),
  v: z.number(),
});

export const vaultAnalyticsMarketSchema = z.object({
  market_id: z.string(),
  adapter_type: z.string(),
  collateral_symbol: z.string().nullable(),
  loan_symbol: z.string().nullable(),
  allocation_usd: z.number(),
  allocation_pct: z.number(),
  lltv: z.number().nullable(),
  utilization: z.number().nullable(),
  supply_apy: z.number().nullable(),
  liquidity_usd: z.number().nullable(),
});

export const vaultAnalyticsSchema = z.object({
  chain_id: z.number().int().positive(),
  vault_address: z.string(),
  apy_history: z.array(vaultAnalyticsPointSchema),
  tvl_history: z.array(vaultAnalyticsPointSchema),
  markets: z.array(vaultAnalyticsMarketSchema),
  weighted_lltv: z.number().nullable(),
  weighted_utilization: z.number().nullable(),
  fetched_at: z.number().optional(),
});

export type VaultAnalyticsPoint = z.infer<typeof vaultAnalyticsPointSchema>;
export type VaultAnalyticsMarket = z.infer<typeof vaultAnalyticsMarketSchema>;
export type VaultAnalytics = z.infer<typeof vaultAnalyticsSchema>;

async function getJson(path: string, unavailableMessage: string): Promise<unknown> {
  // Same-origin Next.js route handlers proxy the Atlas backend (no CORS needed).
  const response = await fetch(path, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(unavailableMessage);
  }
  return response.json();
}

/**
 * Approved, onchain-verified Tezos X vaults.
 */
export async function getVaultOpportunities(): Promise<VaultsEnvelope> {
  const raw = await getJson("/api/vaults?limit=100", "Vault opportunities are currently unavailable.");
  return vaultsEnvelopeSchema.parse(raw);
}

/**
 * Top 10 curated external-chain Morpho V2 vaults and Midnight fixed-rate markets for Tezos X Earn users.
 */
export async function getCrossChainOpportunities(): Promise<OpportunitiesEnvelope> {
  const raw = await getJson("/api/opportunities?limit=10", "Cross-chain opportunities are currently unavailable.");
  return opportunitiesEnvelopeSchema.parse(raw);
}

export async function getCrossChainOpportunityById(
  chainId: number,
  identifier: string,
): Promise<VaultOpportunity | null> {
  const response = await fetch(`/api/opportunities/${chainId}/${encodeURIComponent(identifier)}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error("Cross-chain opportunity detail is currently unavailable.");
  }
  return opportunitySchema.parse(await response.json());
}

/**
 * Fetches cached Morpho Vault V2 history (APY / TVL) and underlying market LLTV, utilization, and supply APY.
 */
export async function getVaultAnalytics(chainId: number, address: string): Promise<VaultAnalytics> {
  const raw = await getJson(
    `/api/opportunities/${chainId}/${encodeURIComponent(address)}/analytics`,
    "Vault analytics are currently unavailable.",
  );
  return vaultAnalyticsSchema.parse(raw);
}
