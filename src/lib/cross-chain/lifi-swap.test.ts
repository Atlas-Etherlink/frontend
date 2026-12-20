import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicClient } from "viem";
import { TEZOS_X_DEPOSIT_TOKENS } from "@/lib/chain-config/chains";
import { fetchTezosXSwapQuote } from "./lifi-swap";

const ACCOUNT = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const ROUTER = "0x1234567890123456789012345678901234567890";
const USDC = TEZOS_X_DEPOSIT_TOKENS.find((t) => t.symbol === "USDC")!;
const XTZ = TEZOS_X_DEPOSIT_TOKENS.find((t) => t.symbol === "XTZ")!;
const WXTZ = TEZOS_X_DEPOSIT_TOKENS.find((t) => t.symbol === "WXTZ")!;

describe("fetchTezosXSwapQuote", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("skips ERC-20 approve step for native XTZ swaps on Tezos X", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tool: "fly",
          estimate: {
            toAmount: "9265428",
            toAmountMin: "9200000",
            gasCosts: [{ amountUSD: "0.0008" }],
          },
          transactionRequest: {
            to: ROUTER,
            data: "0x1234",
            value: "50000000000000000000",
            chainId: 42793,
          },
        }),
        { status: 200 },
      ),
    );

    const fakeClient = { readContract: vi.fn() } as unknown as PublicClient;
    const quote = await fetchTezosXSwapQuote({
      account: ACCOUNT,
      fromToken: XTZ,
      toToken: USDC,
      fromAmount: 50_000_000_000_000_000_000n,
      publicClient: fakeClient,
    });

    expect(quote.tool).toBe("fly");
    expect(quote.toAmount).toBe(9_265_428n);
    expect(quote.txs).toHaveLength(1);
    expect(quote.txs[0]!.step).toBe("swap");
    expect(quote.txs[0]!.value).toBe(50_000_000_000_000_000_000n);
  });

  it("includes exact ERC-20 approve step when WXTZ allowance is insufficient", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tool: "kyberswap",
          estimate: {
            approvalAddress: ROUTER,
            toAmount: "5000000",
            feeCosts: [{ amountUSD: "0.05" }],
          },
          transactionRequest: {
            to: ROUTER,
            data: "0xabcd",
            value: "0",
            chainId: 42793,
          },
        }),
        { status: 200 },
      ),
    );

    const fakeClient = { readContract: vi.fn().mockResolvedValue(0n) } as unknown as PublicClient;
    const quote = await fetchTezosXSwapQuote({
      account: ACCOUNT,
      fromToken: WXTZ,
      toToken: USDC,
      fromAmount: 25_000_000_000_000_000_000n,
      publicClient: fakeClient,
    });

    expect(quote.txs).toHaveLength(2);
    expect(quote.txs[0]!.step).toBe("approve");
    expect(quote.txs[1]!.step).toBe("swap");
  });

  it("rejects quotes targeting an unexpected chainId", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tool: "fly",
          estimate: { toAmount: "1000000" },
          transactionRequest: { to: ROUTER, data: "0x01", value: "0", chainId: 8453 },
        }),
        { status: 200 },
      ),
    );

    const fakeClient = { readContract: vi.fn() } as unknown as PublicClient;
    await expect(
      fetchTezosXSwapQuote({
        account: ACCOUNT,
        fromToken: XTZ,
        toToken: USDC,
        fromAmount: 5_000_000_000_000_000_000n,
        publicClient: fakeClient,
      }),
    ).rejects.toThrow(/unexpected chainId 8453/);
  });
});
