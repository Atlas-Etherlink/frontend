import { z } from "zod";

export const vaultActionTypeSchema = z.enum(["deposit", "mint", "withdraw", "redeem"]);
export type VaultActionType = z.infer<typeof vaultActionTypeSchema>;

export const VAULT_ACTIONS_READINESS = true as const;
