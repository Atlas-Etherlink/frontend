import {
  ContractFunctionRevertedError,
  ContractFunctionExecutionError,
  erc4626Abi,
  UserRejectedRequestError,
  WaitForTransactionReceiptTimeoutError,
  type Hash,
} from "viem";
import { describe, expect, it, vi } from "vitest";
import { parseAmountInput } from "./amount";
import { executeDeposit, planDeposit, type ExecuteDepositParams } from "./deposit";
import { classifyTxError } from "./errors";

const VAULT = "0x7a78bB51D513b8c63e2BB9bd3F1c223B613a10aF";
const ASSET = "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9";
const USER = "0x00000000000000000000000000000000000000Aa";
const HASH_A = `0x${"a".repeat(64)}` as Hash;
const HASH_B = `0x${"b".repeat(64)}` as Hash;

describe("parseAmountInput", () => {
  it("parses whole and fractional amounts into base units", () => {
    expect(parseAmountInput("100", 6)).toEqual({ ok: true, value: 100_000_000n });
    expect(parseAmountInput("12.5", 6)).toEqual({ ok: true, value: 12_500_000n });
    expect(parseAmountInput(".5", 6)).toEqual({ ok: true, value: 500_000n });
    expect(parseAmountInput("1.", 6)).toEqual({ ok: true, value: 1_000_000n });
  });

  it("rejects instead of rounding", () => {
    expect(parseAmountInput("1.0000001", 6)).toEqual({ ok: false, reason: "too-many-decimals" });
    expect(parseAmountInput("", 6)).toEqual({ ok: false, reason: "empty" });
    expect(parseAmountInput("0.000", 6)).toEqual({ ok: false, reason: "zero" });
    expect(parseAmountInput("1e6", 6)).toEqual({ ok: false, reason: "invalid" });
    expect(parseAmountInput("-1", 6)).toEqual({ ok: false, reason: "invalid" });
    expect(parseAmountInput(".", 6)).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("planDeposit", () => {
  const ctx = { assetBalance: 1_000n, allowance: 0n, maxDeposit: 10_000n };

  it("asks for an exact approval only when the allowance is short", () => {
    expect(planDeposit(500n, ctx)).toEqual({ ok: true, needsApproval: true });
    expect(planDeposit(500n, { ...ctx, allowance: 500n })).toEqual({ ok: true, needsApproval: false });
  });

  it("refuses amounts above the balance or the vault's max deposit", () => {
    expect(planDeposit(1_001n, ctx)).toEqual({ ok: false, issue: "exceeds-balance" });
    expect(planDeposit(900n, { ...ctx, maxDeposit: 800n })).toEqual({ ok: false, issue: "exceeds-max-deposit" });
  });
});

type ReceiptWaitArgs = { onReplaced?: (r: { reason: string; transaction: { hash: Hash } }) => void };

function makeClients(opts: {
  chainId?: number;
  writeContract?: () => Promise<Hash>;
  waitForTransactionReceipt?: (args: ReceiptWaitArgs) => Promise<unknown>;
  simulateContract?: () => Promise<unknown>;
} = {}) {
  const publicClient = {
    estimateContractGas: vi.fn(async () => 100_000n),
    simulateContract: vi.fn(opts.simulateContract ?? (async () => ({ request: { address: VAULT } }))),
    waitForTransactionReceipt: vi.fn(
      opts.waitForTransactionReceipt ?? (async () => ({ status: "success", transactionHash: HASH_A })),
    ),
  };
  const walletClient = {
    account: { address: USER, type: "json-rpc" },
    chain: undefined,
    getChainId: vi.fn(async () => opts.chainId ?? 42793),
    writeContract: vi.fn(opts.writeContract ?? (async () => HASH_A)),
  };
  const params = {
    publicClient,
    walletClient,
    chainId: 42793,
    vault: VAULT,
    asset: ASSET,
    amount: 100n,
    needsApproval: false,
  } as unknown as ExecuteDepositParams;
  return { publicClient, walletClient, params };
}

async function failureOf(params: ExecuteDepositParams) {
  const error = await executeDeposit(params).catch((e: unknown) => e);
  return classifyTxError(error);
}

describe("executeDeposit failure states", () => {
  it("reports a wallet rejection and sends nothing further", async () => {
    const { params, walletClient } = makeClients({
      writeContract: async () => {
        throw new UserRejectedRequestError(new Error("User rejected"));
      },
    });
    expect((await failureOf({ ...params, needsApproval: true })).kind).toBe("rejected");
    // Approval was rejected, so the deposit was never requested.
    expect(walletClient.writeContract).toHaveBeenCalledTimes(1);
  });

  it("treats an EIP-1193 4001 error as a rejection", async () => {
    const { params } = makeClients({
      writeContract: async () => {
        throw Object.assign(new Error("denied"), { code: 4001 });
      },
    });
    expect((await failureOf(params)).kind).toBe("rejected");
  });

  it("refuses to ask for a signature on the wrong network", async () => {
    const { params, walletClient, publicClient } = makeClients({ chainId: 1 });
    expect((await failureOf(params)).kind).toBe("wrong-network");
    expect(publicClient.simulateContract).not.toHaveBeenCalled();
    expect(walletClient.writeContract).not.toHaveBeenCalled();
  });

  it("never signs when the simulation reverts", async () => {
    const revert = new ContractFunctionExecutionError(
      new ContractFunctionRevertedError({ abi: erc4626Abi, functionName: "deposit", message: "ERC20: insufficient allowance" }),
      { abi: erc4626Abi, functionName: "deposit", args: [100n, USER], contractAddress: VAULT },
    );
    const { params, walletClient } = makeClients({
      simulateContract: async () => {
        throw revert;
      },
    });
    const failure = await failureOf(params);
    expect(failure.kind).toBe("simulation-failed");
    expect(walletClient.writeContract).not.toHaveBeenCalled();
  });

  it("reports a reverted receipt as a failure, not success", async () => {
    const { params } = makeClients({
      waitForTransactionReceipt: async () => ({ status: "reverted", transactionHash: HASH_A }),
    });
    expect(await failureOf(params)).toMatchObject({ kind: "reverted", hash: HASH_A });
  });

  it("reports a timeout as unconfirmed", async () => {
    const { params } = makeClients({
      waitForTransactionReceipt: async () => {
        throw new WaitForTransactionReceiptTimeoutError({ hash: HASH_A });
      },
    });
    expect((await failureOf(params)).kind).toBe("timeout");
  });

  it("reports a cancelled or replaced transaction", async () => {
    for (const reason of ["cancelled", "replaced"] as const) {
      const { params } = makeClients({
        waitForTransactionReceipt: async ({ onReplaced }) => {
          onReplaced?.({ reason, transaction: { hash: HASH_B } });
          return { status: "success", transactionHash: HASH_B };
        },
      });
      expect(await failureOf(params)).toMatchObject({ kind: "replaced", hash: HASH_B });
    }
  });

  it("accepts a repriced (sped-up) transaction", async () => {
    const { params } = makeClients({
      waitForTransactionReceipt: async ({ onReplaced }) => {
        onReplaced?.({ reason: "repriced", transaction: { hash: HASH_B } });
        return { status: "success", transactionHash: HASH_B };
      },
    });
    const result = await executeDeposit(params);
    expect(result.receipt).toMatchObject({ status: "success", transactionHash: HASH_B });
  });

  it("sends every write with the gas estimate plus a 30% margin", async () => {
    const { params, walletClient } = makeClients();
    await executeDeposit({ ...params, needsApproval: true });
    expect(walletClient.writeContract).toHaveBeenCalledTimes(2);
    for (const [args] of walletClient.writeContract.mock.calls as unknown as [{ gas: bigint }][]) {
      expect(args.gas).toBe(130_000n);
    }
  });

  it("approves the exact amount, to the vault, before depositing", async () => {
    const { params, publicClient } = makeClients();
    await executeDeposit({ ...params, needsApproval: true, amount: 250n });
    const calls = publicClient.simulateContract.mock.calls as unknown as [{ functionName: string; args: unknown[] }][];
    expect(calls.map(([c]) => c.functionName)).toEqual(["approve", "deposit"]);
    expect(calls[0]![0].args).toEqual([VAULT, 250n]);
    expect(calls[1]![0].args).toEqual([250n, USER]);
  });
});
