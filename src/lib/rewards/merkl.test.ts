import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicClient } from "viem";
import type { TxWalletClient } from "@/lib/vault-actions";
import { executeMerklClaim, fetchUserMerklRewardsForChain } from "./merkl";

const ACCOUNT = "0x00000000000000000000000000000000000000Aa";
const TOKEN = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const ROOT = ("0x" + "11".repeat(32)) as `0x${string}`;
const PROOF = ("0x" + "22".repeat(32)) as `0x${string}`;

describe("Merkl v4 rewards", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("parses claimable = cumulative - claimed and ignores other recipients", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            chain: { id: 8453, name: "Base" },
            rewards: [
              {
                recipient: ACCOUNT,
                amount: "1500000",
                claimed: "500000",
                pending: "250000",
                root: ROOT,
                distributionLayer: "TREE",
                proofs: [PROOF],
                token: { address: TOKEN, chainId: 8453, symbol: "USDC", decimals: 6 },
                breakdowns: [{ campaignId: "0xcamp1" }],
              },
              {
                recipient: "0x00000000000000000000000000000000000000Bb",
                amount: "9000000",
                claimed: "0",
                pending: "0",
                root: ROOT,
                distributionLayer: "TREE",
                proofs: [PROOF],
                token: { address: TOKEN, chainId: 8453, symbol: "USDC", decimals: 6 },
              },
            ],
          },
        ]),
        { status: 200 },
      ),
    );

    const rewards = await fetchUserMerklRewardsForChain(ACCOUNT, 8453);
    expect(rewards).toHaveLength(1);
    expect(rewards[0]!.claimableAmount).toBe(1_000_000n);
    expect(rewards[0]!.pendingAmount).toBe(250_000n);
    expect(rewards[0]!.canClaimOnchain).toBe(true);
  });

  it("refuses to claim if Distributor has no bytecode on target chain", async () => {
    const publicClient = {
      getCode: vi.fn().mockResolvedValue("0x"),
    } as unknown as PublicClient;

    const walletClient = {
      account: { address: ACCOUNT },
      getChainId: vi.fn().mockResolvedValue(8453),
    } as unknown as TxWalletClient;

    await expect(
      executeMerklClaim({
        publicClient,
        walletClient,
        chainId: 8453,
        rewards: [
          {
            chainId: 8453,
            chainName: "Base",
            recipient: ACCOUNT,
            tokenAddress: TOKEN,
            tokenSymbol: "USDC",
            tokenDecimals: 6,
            cumulativeAmount: 1_500_000n,
            claimedAmount: 500_000n,
            claimableAmount: 1_000_000n,
            pendingAmount: 0n,
            merkleRoot: ROOT,
            proofs: [PROOF],
            canClaimOnchain: true,
            campaignIds: [],
          },
        ],
      }),
    ).rejects.toThrow(/no deployed bytecode/);
  });
});
