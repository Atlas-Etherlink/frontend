import type { NetworkId } from "@/lib/chain-config/networks";

/** Enshrined Tezos X Michelson -> EVM NAC gateway contract. */
export const NAC_MICHELSON_GATEWAY = "KT18oDJJKXMKhfE1bSuAPGp92pYcwVDiqsPw" as const;

/** Enshrined Tezos X EVM -> Michelson NAC gateway precompile (EIP-55 checksummed). */
export const NAC_EVM_PRECOMPILE = "0xfF00000000000000000000000000000000000007" as const;

/** Tezos Michelson chain IDs probed from each network's Michelson RPC. */
export const TEZOS_CHAIN_IDS: Record<NetworkId, string> = {
  mainnet: "NetXohUVN5QWR4f",
  shadownet: "NetXtLrzvQDobza",
  previewnet: "NetXY2oPPzkxUW1",
};

/** 1 mutez = 10^12 wei (XTZ has 6 decimals on Michelson, 18 on EVM). */
export const WEI_PER_MUTEZ = 1_000_000_000_000n;

/**
 * Feature flag gating `%call_evm` transaction writes from Tezos `tz1` wallets.
 * Strictly `false` by default until Shadownet withdraw proof and security audit complete.
 */
export function isTz1NacWritesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_TZ1_NAC === "true";
}
