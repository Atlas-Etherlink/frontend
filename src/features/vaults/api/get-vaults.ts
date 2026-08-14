import { vaultsEnvelopeSchema, type VaultsEnvelope } from "../types";

const apiBaseUrl = process.env.NEXT_PUBLIC_ATLAS_API_URL ?? "http://127.0.0.1:8001";

/**
 * Fetches read-only vault opportunities from the Atlas backend.
 */
export async function getVaultOpportunities(): Promise<VaultsEnvelope> {
  const response = await fetch(`${apiBaseUrl}/v1/vaults?limit=100`, {
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Vault opportunities are currently unavailable.");
  }

  const rawJson: unknown = await response.json();
  return vaultsEnvelopeSchema.parse(rawJson);
}
