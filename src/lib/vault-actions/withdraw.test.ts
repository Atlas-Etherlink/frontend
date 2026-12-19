import { UserRejectedRequestError, type Hash } from "viem";
import { describe, expect, it, vi } from "vitest";
import { classifyTxError } from "./errors";
import { executeWithdraw, planWithdraw, withdrawableNow, type ExecuteWithdrawParams } from "./withdraw";

const VAULT = "0x7a78bB51D513b8c63e2BB9bd3F1c223B613a10aF";
const USER = "0x00000000000000000000000000000000000000Aa";
const HASH = `0x${"a".repeat(64)}` as Hash;

// Real values read on a mainnet fork: MetaMorpho's maxRedeem sits below the balance after rounding.
const fork = {
  shareBalance: 596_884_255_184_943_016_491n,
  maxRedeem: 596_884_254_660_682_391_438n,
  positionAssets: 600_000_000n,
  maxWithdraw: 600_000_000n,
};

describe("planWithdraw", () => {
  it("redeems every share for a full exit, even when maxRedeem is rounded below the balance", () => {
    expect(planWithdraw(fork.positionAssets, fork)).toEqual({
      ok: true,
      full: true,
      call: { fn: "redeem", shares: fork.shareBalance },
    });
  });

  it("uses withdraw for an exact partial amount", () => {
    expect(planWithdraw(400_000_000n, fork)).toEqual({ ok: true, full: false, call: { fn: "withdraw", assets: 400_000_000n } });
  });

  it("refuses more than the position", () => {
    expect(planWithdraw(600_000_001n, fork)).toEqual({ ok: false, issue: "exceeds-position" });
  });

  it("refuses more than the vault can pay out right now", () => {
    const tight = { ...fork, maxWithdraw: 250_000_000n };
    expect(planWithdraw(300_000_000n, tight)).toEqual({ ok: false, issue: "exceeds-liquidity" });
    expect(planWithdraw(fork.positionAssets, tight)).toEqual({ ok: false, issue: "exceeds-liquidity" });
    expect(planWithdraw(250_000_000n, tight)).toMatchObject({ ok: true, full: false });
  });

  it("reports no position", () => {
    expect(planWithdraw(1n, { shareBalance: 0n, positionAssets: 0n, maxWithdraw: 0n })).toEqual({ ok: false, issue: "no-position" });
  });
});

describe("withdrawableNow", () => {
  it("is the whole position when liquidity covers it, else the liquidity limit", () => {
    expect(withdrawableNow(fork)).toBe(600_000_000n);
    expect(withdrawableNow({ ...fork, maxWithdraw: 250_000_000n })).toBe(250_000_000n);
  });
});

function makeClients(opts: { chainId?: number; writeContract?: () => Promise<Hash> } = {}) {
  const publicClient = {
    estimateContractGas: vi.fn(async () => 100_000n),
    simulateContract: vi.fn(async () => ({ request: { address: VAULT } })),
    waitForTransactionReceipt: vi.fn(async () => ({ status: "success", transactionHash: HASH })),
  };
  const walletClient = {
    account: { address: USER, type: "json-rpc" },
    chain: undefined,
    getChainId: vi.fn(async () => opts.chainId ?? 42793),
    writeContract: vi.fn(opts.writeContract ?? (async () => HASH)),
  };
  return { publicClient, walletClient };
}

const params = (c: ReturnType<typeof makeClients>, call: ExecuteWithdrawParams["call"]) =>
  ({ ...c, chainId: 42793, vault: VAULT, call }) as unknown as ExecuteWithdrawParams;

describe("executeWithdraw", () => {
  it("withdraws to and from the connected account only", async () => {
    const c = makeClients();
    await executeWithdraw(params(c, { fn: "withdraw", assets: 5n }));
    expect(c.publicClient.simulateContract).toHaveBeenCalledWith(
      expect.objectContaining({ functionName: "withdraw", args: [5n, USER, USER] }),
    );
  });

  it("redeems shares to and from the connected account only", async () => {
    const c = makeClients();
    await executeWithdraw(params(c, { fn: "redeem", shares: 7n }));
    expect(c.publicClient.simulateContract).toHaveBeenCalledWith(
      expect.objectContaining({ functionName: "redeem", args: [7n, USER, USER] }),
    );
  });

  it("never simulates or signs on the wrong network", async () => {
    const c = makeClients({ chainId: 8453 });
    const error = await executeWithdraw(params(c, { fn: "redeem", shares: 7n })).catch((e: unknown) => e);
    expect(classifyTxError(error).kind).toBe("wrong-network");
    expect(c.publicClient.simulateContract).not.toHaveBeenCalled();
    expect(c.walletClient.writeContract).not.toHaveBeenCalled();
  });

  it("sends the gas estimate plus a 30% margin", async () => {
    const c = makeClients();
    await executeWithdraw(params(c, { fn: "withdraw", assets: 5n }));
    expect(c.walletClient.writeContract).toHaveBeenCalledWith(expect.objectContaining({ gas: 130_000n }));
  });

  it("reports a wallet rejection", async () => {
    const c = makeClients({
      writeContract: async () => {
        throw new UserRejectedRequestError(new Error("no"));
      },
    });
    const error = await executeWithdraw(params(c, { fn: "withdraw", assets: 5n })).catch((e: unknown) => e);
    expect(classifyTxError(error).kind).toBe("rejected");
  });
});
