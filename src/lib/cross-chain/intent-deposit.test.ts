import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicClient } from "viem";
import { buildDestinationVaultCalls, fetchCrossChainIntentQuote } from "./intent-deposit";

const ACCOUNT = "0x00000000000000000000000000000000000000Aa";
const BASE_VAULT = "0x050cE30b927Da55177A4914EC73480238BAD56f0";
const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const SOLVER_ROUTER = "0x1234567890123456789012345678901234567890";

describe("cross-chain intent deposit", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("encodes exact approve and deposit calldata targeting the user's non-custodial address", () => {
    const calls = buildDestinationVaultCalls({
      destinationAsset: BASE_USDC,
      destinationVault: BASE_VAULT,
      destinationAmount: 100_000_000n,
      recipient: ACCOUNT,
    });
    expect(calls.approveData.startsWith("0x095ea7b3")).toBe(true);
    expect(calls.depositData.startsWith("0x6e553f65")).toBe(true);
    expect(calls.depositData.toLowerCase()).toContain(ACCOUNT.slice(2).toLowerCase());
  });

  it("uses Relay primary when available and falls back to LI.FI Composer with exact approval", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      // 1st call: Relay fails -> triggers LI.FI fallback
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
      // 2nd call: LI.FI Composer succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            tool: "stargateV2",
            estimate: {
              approvalAddress: SOLVER_ROUTER,
              fromAmount: "100250000",
              toAmount: "100000000",
              executionDuration: 25,
              feeCosts: [{ amountUSD: "0.25" }],
            },
            transactionRequest: {
              to: SOLVER_ROUTER,
              data: "0xabcdef12",
              value: "0",
              chainId: 42793,
            },
          }),
          { status: 200 },
        ),
      );

    const fakeOriginClient = {
      readContract: vi.fn().mockResolvedValue(0n), // zero existing allowance -> requires exact approve
    } as unknown as PublicClient;

    const quote = await fetchCrossChainIntentQuote({
      account: ACCOUNT,
      destinationChainId: 8453,
      destinationVault: BASE_VAULT,
      destinationAsset: BASE_USDC,
      destinationDepositAmount: 100_000_000n,
      originPublicClient: fakeOriginClient,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(quote.provider).toBe("lifi");
    expect(quote.originAmountIn).toBe(100_250_000n);
    expect(quote.txs).toHaveLength(2);
    expect(quote.txs[0]!.step).toBe("approve");
    expect(quote.txs[1]!.step).toBe("solver_deposit");
  });
});
