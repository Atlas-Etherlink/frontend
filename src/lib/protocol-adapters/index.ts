import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import type { VaultOpportunity } from "@/features/vaults/types";
import { morphoMidnightAdapter } from "./morpho-midnight";
import { morphoV11Adapter } from "./morpho-v1-1";
import { morphoV2Adapter } from "./morpho-v2";

export type ProtocolAdapterKind = "morpho_v1_1" | "morpho_v2" | "morpho_midnight";

/**
 * Strictly routes every opportunity to its isolated protocol adapter.
 * Never folds Midnight fixed-term positions or Morpho V2 vaults into MetaMorpho V1.1 logic.
 */
export function resolveProtocolAdapterKind(
  item: Pick<VaultOpportunity, "chain_id" | "version">,
): ProtocolAdapterKind {
  if (item.version === "midnight") {
    return "morpho_midnight";
  }
  if (item.version === "v2") {
    return "morpho_v2";
  }
  if (item.chain_id === ETHERLINK_CHAIN_ID && (item.version === "v1.1" || item.version === "v1")) {
    return "morpho_v1_1";
  }
  throw new Error(`Unsupported protocol/chain combination: version=${item.version}, chain=${item.chain_id}`);
}

export { morphoV11Adapter, morphoV2Adapter, morphoMidnightAdapter };
export * from "./morpho-v2";
export * from "./morpho-midnight";
