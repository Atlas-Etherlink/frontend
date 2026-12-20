import {
  opportunitiesEnvelopeSchema,
  opportunitySchema,
  vaultsEnvelopeSchema,
  type OpportunitiesEnvelope,
  type VaultOpportunity,
  type VaultsEnvelope,
} from "../types";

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
