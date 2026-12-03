/**
 * First-deposit acknowledgement, stored per account in this browser. Bump the version when the
 * acknowledgement text changes so every account confirms the new text.
 */
export const ACKNOWLEDGEMENT_VERSION = 1;

export function acknowledgementKey(account: string): string {
  return `atlas.deposit-ack.v${ACKNOWLEDGEMENT_VERSION}:${account.toLowerCase()}`;
}

function browserStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

export function hasAcknowledged(account: string, storage: Pick<Storage, "getItem"> | undefined = browserStorage()): boolean {
  try {
    return storage?.getItem(acknowledgementKey(account)) != null;
  } catch {
    return false;
  }
}

export function recordAcknowledgement(account: string, storage: Pick<Storage, "setItem"> | undefined = browserStorage()): void {
  try {
    storage?.setItem(acknowledgementKey(account), new Date().toISOString());
  } catch {
    // Storage can be unavailable (private mode). The user is asked again next time, which is safe.
  }
}

export const ACKNOWLEDGEMENT_POINTS = [
  "Atlas is an interface. Your deposit goes into a Morpho vault run by its owner and curator, not to Atlas.",
  "Deposits can lose value through bad debt, smart contract bugs, oracle failures, or decisions by the vault owner.",
  "You may not be able to withdraw everything at once when the vault's markets are heavily borrowed.",
  "Yield is variable and not guaranteed.",
] as const;
