import { describe, expect, it } from "vitest";
import { acknowledgementKey, hasAcknowledged, recordAcknowledgement } from "@/lib/vault-actions";
import { parseWalletChainId } from "./useDepositFlow";

describe("parseWalletChainId", () => {
  it("reads CAIP-2 and plain chain ids", () => {
    expect(parseWalletChainId("eip155:42793")).toBe(42793);
    expect(parseWalletChainId("42793")).toBe(42793);
    expect(parseWalletChainId(undefined)).toBeUndefined();
    expect(parseWalletChainId("eip155:abc")).toBeUndefined();
  });
});

describe("first-deposit acknowledgement", () => {
  it("is stored per account, case-insensitively", () => {
    window.localStorage.clear();
    const account = "0x00000000000000000000000000000000000000Aa";
    expect(hasAcknowledged(account)).toBe(false);
    recordAcknowledgement(account);
    expect(hasAcknowledged(account.toLowerCase())).toBe(true);
    expect(hasAcknowledged("0x00000000000000000000000000000000000000Bb")).toBe(false);
    expect(acknowledgementKey(account)).toBe(`atlas.deposit-ack.v1:${account.toLowerCase()}`);
  });
});
