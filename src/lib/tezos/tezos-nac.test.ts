import { decodeAbiParameters, getAddress, type Hex } from "viem";
import { describe, expect, it, vi } from "vitest";
import {
  buildNacApproveAndDepositBatch,
  buildNacEntryDepositBatch,
  buildNacRedeemOperation,
  buildNacWithdrawOperation,
  fetchTezosNativeBalanceMutez,
  isTz1NacWritesEnabled,
  isValidTezosImplicitAddress,
  NAC_MICHELSON_GATEWAY,
  resolveEvmToTezosAlias,
  resolveTezosToEvmAlias,
  roundDownToMutezWei,
  verifyTezosChainId,
  weiToWholeMutez,
} from "./index";

const TZ1_A = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";
const ALIAS_A = getAddress("0x1111111111111111111111111111111111111111");
const TOKEN = getAddress("0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9");
const VAULT = getAddress("0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af");
const NAC_ENTRY = getAddress("0x2222222222222222222222222222222222222222");

describe("Tezos implicit address validation", () => {
  it("accepts valid tz1/tz2/tz3/tz4 addresses", () => {
    expect(isValidTezosImplicitAddress(TZ1_A)).toBe(true);
    expect(isValidTezosImplicitAddress("tz2" + "1".repeat(33))).toBe(true);
    expect(isValidTezosImplicitAddress("tz3" + "a".repeat(33))).toBe(true);
    expect(isValidTezosImplicitAddress("tz4" + "Z".repeat(33))).toBe(true);
  });

  it("rejects EVM, KT1, short, or invalid base58 addresses", () => {
    expect(isValidTezosImplicitAddress(ALIAS_A)).toBe(false);
    expect(isValidTezosImplicitAddress(NAC_MICHELSON_GATEWAY)).toBe(false);
    expect(isValidTezosImplicitAddress("tz1short")).toBe(false);
    expect(isValidTezosImplicitAddress("tz1" + "0".repeat(33))).toBe(false); // 0 is not base58
    expect(isValidTezosImplicitAddress("tz1" + "O".repeat(33))).toBe(false); // O is not base58
  });
});

describe("Dynamic RPC alias lookup & Michelson reads", () => {
  it("resolves tz1 -> checksummed EVM alias via tez_getTezosEthereumAddress", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ jsonrpc: "2.0", id: 1, result: ALIAS_A.toLowerCase() }),
    })) as unknown as typeof fetch;

    const resolved = await resolveTezosToEvmAlias("https://rpc.example", TZ1_A, fetchMock);
    expect(resolved).toBe(ALIAS_A);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://rpc.example",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("tez_getTezosEthereumAddress"),
      }),
    );
  });

  it("throws on JSON-RPC errors and invalid tz1 input", async () => {
    const errorFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ error: { message: "unknown address" } }),
    })) as unknown as typeof fetch;

    await expect(resolveTezosToEvmAlias("https://rpc.example", TZ1_A, errorFetch)).rejects.toThrow("unknown address");
    await expect(resolveTezosToEvmAlias("https://rpc.example", "not-a-tz1", errorFetch)).rejects.toThrow(
      "valid Tezos implicit address",
    );
  });

  it("resolves EVM alias -> tz1 via tez_getEthereumTezosAddress", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ jsonrpc: "2.0", id: 1, result: TZ1_A }),
    })) as unknown as typeof fetch;

    const resolved = await resolveEvmToTezosAlias("https://rpc.example", ALIAS_A, fetchMock);
    expect(resolved).toBe(TZ1_A);
  });

  it("reads mutez balance and verifies chain ID from Michelson RPC", async () => {
    const balFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => "5000000",
    })) as unknown as typeof fetch;
    expect(await fetchTezosNativeBalanceMutez("https://michelson.example/", TZ1_A, balFetch)).toBe(5_000_000n);

    const chainOkFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => "NetXohUVN5QWR4f",
    })) as unknown as typeof fetch;
    await expect(
      verifyTezosChainId("https://michelson.example", "NetXohUVN5QWR4f", chainOkFetch),
    ).resolves.toBeUndefined();
    await expect(
      verifyTezosChainId("https://michelson.example", "NetXtLrzvQDobza", chainOkFetch),
    ).rejects.toThrow("Wrong Tezos chain ID");
  });
});

describe("Mutez rounding helpers", () => {
  it("rounds down to multiples of 10^12 wei and rejects negative values", () => {
    expect(roundDownToMutezWei(1_234_999_999_999_999n)).toBe(1_234_000_000_000_000n);
    expect(weiToWholeMutez(1_234_999_999_999_999n)).toBe(1_234n);
    expect(roundDownToMutezWei(999_999_999_999n)).toBe(0n);
    expect(() => roundDownToMutezWei(-1n)).toThrow("non-negative");
    expect(() => weiToWholeMutez(-1n)).toThrow("non-negative");
  });
});

describe("NAC %call_evm payload builders", () => {
  it("builds [approve, deposit] batch targeting callerAlias with no 0x prefix or selector", () => {
    const [approveOp, depositOp] = buildNacApproveAndDepositBatch({
      token: TOKEN,
      vault: VAULT,
      assets: 250_000_000n,
      callerAlias: ALIAS_A,
    });

    expect(approveOp.to).toBe(NAC_MICHELSON_GATEWAY);
    expect(approveOp.parameter.entrypoint).toBe("call_evm");
    expect(approveOp.parameter.value.args[0].string).toBe(TOKEN);
    expect(approveOp.parameter.value.args[1].string).toBe("approve(address,uint256)");
    const approveHex = approveOp.parameter.value.args[2].bytes;
    expect(approveHex.startsWith("0x")).toBe(false);
    const [spender, approveAmt] = decodeAbiParameters(
      [{ type: "address" }, { type: "uint256" }],
      `0x${approveHex}` as Hex,
    );
    expect(spender).toBe(VAULT);
    expect(approveAmt).toBe(250_000_000n);

    expect(depositOp.to).toBe(NAC_MICHELSON_GATEWAY);
    expect(depositOp.parameter.value.args[0].string).toBe(VAULT);
    expect(depositOp.parameter.value.args[1].string).toBe("deposit(uint256,address)");
    const depositHex = depositOp.parameter.value.args[2].bytes;
    expect(depositHex.startsWith("0x")).toBe(false);
    const [depositAmt, receiver] = decodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }],
      `0x${depositHex}` as Hex,
    );
    expect(depositAmt).toBe(250_000_000n);
    expect(receiver).toBe(ALIAS_A);
  });

  it("builds [approve, depositForSelf] batch targeting AtlasNacEntry", () => {
    const [approveOp, depositOp] = buildNacEntryDepositBatch({
      token: TOKEN,
      nacEntry: NAC_ENTRY,
      tezosAddress: TZ1_A,
      assets: 100_000_000n,
      minShares: 99_000_000n,
    });
    expect(approveOp.parameter.value.args[0].string).toBe(TOKEN);
    expect(depositOp.parameter.value.args[0].string).toBe(NAC_ENTRY);
    expect(depositOp.parameter.value.args[1].string).toBe("depositForSelf(string,uint256,uint256)");
    const [tzAddr, amt, minShares] = decodeAbiParameters(
      [{ type: "string" }, { type: "uint256" }, { type: "uint256" }],
      `0x${depositOp.parameter.value.args[2].bytes}` as Hex,
    );
    expect(tzAddr).toBe(TZ1_A);
    expect(amt).toBe(100_000_000n);
    expect(minShares).toBe(99_000_000n);

    expect(() =>
      buildNacEntryDepositBatch({
        token: TOKEN,
        nacEntry: NAC_ENTRY,
        tezosAddress: "invalid-tz1",
        assets: 100n,
        minShares: 0n,
      }),
    ).toThrow("valid Tezos implicit address");
  });

  it("builds withdraw and redeem with both receiver and owner strictly equal to callerAlias", () => {
    const withdrawOp = buildNacWithdrawOperation({ vault: VAULT, assets: 50_000_000n, callerAlias: ALIAS_A });
    const [wAmt, wRecv, wOwner] = decodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "address" }],
      `0x${withdrawOp.parameter.value.args[2].bytes}` as Hex,
    );
    expect(wAmt).toBe(50_000_000n);
    expect(wRecv).toBe(ALIAS_A);
    expect(wOwner).toBe(ALIAS_A);

    const redeemOp = buildNacRedeemOperation({ vault: VAULT, shares: 40_000_000n, callerAlias: ALIAS_A });
    const [rShares, rRecv, rOwner] = decodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "address" }],
      `0x${redeemOp.parameter.value.args[2].bytes}` as Hex,
    );
    expect(rShares).toBe(40_000_000n);
    expect(rRecv).toBe(ALIAS_A);
    expect(rOwner).toBe(ALIAS_A);
  });

  it("rejects zero amounts and zero-address aliases", () => {
    expect(() =>
      buildNacApproveAndDepositBatch({ token: TOKEN, vault: VAULT, assets: 0n, callerAlias: ALIAS_A }),
    ).toThrow("greater than zero");
    expect(() =>
      buildNacApproveAndDepositBatch({
        token: TOKEN,
        vault: VAULT,
        assets: 1n,
        callerAlias: "0x0000000000000000000000000000000000000000",
      }),
    ).toThrow("zero address");
  });

  it("keeps tz1 NAC writes feature-flagged off by default", () => {
    expect(isTz1NacWritesEnabled()).toBe(false);
  });
});
