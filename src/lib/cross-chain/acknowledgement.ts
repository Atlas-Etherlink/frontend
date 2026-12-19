export const CROSS_CHAIN_ACK_VERSION = 1;

export function crossChainAckKey(account: string): string {
  return `atlas.cross-chain-ack.v${CROSS_CHAIN_ACK_VERSION}:${account.toLowerCase()}`;
}

function browserStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

export function hasAcknowledgedCrossChain(
  account: string,
  storage: Pick<Storage, "getItem"> | undefined = browserStorage(),
): boolean {
  try {
    return storage?.getItem(crossChainAckKey(account)) != null;
  } catch {
    return false;
  }
}

export function recordCrossChainAcknowledgement(
  account: string,
  storage: Pick<Storage, "setItem"> | undefined = browserStorage(),
): void {
  try {
    storage?.setItem(crossChainAckKey(account), new Date().toISOString());
  } catch {
    // Private browsing fallback: user re-confirms next time.
  }
}

export const CROSS_CHAIN_UNREVIEWED_POINTS = [
  "This pool passed Atlas's automated data screen (listed, liquidity, fee, and warning gates) but has not undergone manual Atlas security review.",
  "Cross-chain deposits route from Tezos X (42793) through an external solver (Relay or LI.FI) and mint positions directly to your 0x wallet on the target chain.",
  "Subsequent withdrawals, redemptions, and reward claims execute directly on the pool's target chain (Base or Ethereum) and require gas on that network.",
] as const;
