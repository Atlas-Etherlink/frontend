import {
  opportunitiesEnvelopeSchema,
  vaultsEnvelopeSchema,
  type OpportunitiesEnvelope,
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
 * Read-only opportunities on other chains. None are depositable from Tezos X.
 */
export async function getCrossChainOpportunities(): Promise<OpportunitiesEnvelope> {
  const raw = await getJson("/api/opportunities?limit=100", "Cross-chain opportunities are currently unavailable.");
  return opportunitiesEnvelopeSchema.parse(raw);
}
