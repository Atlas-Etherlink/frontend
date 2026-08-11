import { z } from "zod";

export const vaultMetadataSchema = z.object({
  address: z.string(),
  name: z.string(),
  symbol: z.string(),
  asset: z.string(),
  curator: z.string(),
  riskTier: z.enum(["low", "medium", "high", "unverified"]),
  enabled: z.boolean(),
});

export type VaultMetadata = z.infer<typeof vaultMetadataSchema>;

export const MORPHO_DATA_READINESS = true as const;
