import { getAddress, isAddressEqual, type Address, type Hash, type Hex, type PublicClient, type TransactionReceipt } from "viem";
import { z } from "zod";
import { MERKL_DISTRIBUTOR_ADDRESS } from "@/lib/chain-config/chains";
import { assertChain, waitForSuccess, withGasMargin, type TxPhase, type TxWalletClient } from "@/lib/vault-actions/tx";

const MERKL_PROXY_PATH = "/api/rewards/merkl";

export const merklDistributorAbi = [
  {
    inputs: [
      { internalType: "address[]", name: "users", type: "address[]" },
      { internalType: "address[]", name: "tokens", type: "address[]" },
      { internalType: "uint256[]", name: "amounts", type: "uint256[]" },
      { internalType: "bytes32[][]", name: "proofs", type: "bytes32[][]" },
    ],
    name: "claim",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "user", type: "address" },
      { internalType: "address", name: "token", type: "address" },
    ],
    name: "claimed",
    outputs: [
      {
        components: [
          { internalType: "uint208", name: "amount", type: "uint208" },
          { internalType: "uint48", name: "timestamp", type: "uint48" },
          { internalType: "bytes32", name: "merkleRoot", type: "bytes32" },
        ],
        internalType: "struct Distributor.Claim",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
] as const;

const merklRewardItemSchema = z.object({
  recipient: z.string(),
  amount: z.string().default("0"),
  claimed: z.string().default("0"),
  pending: z.string().default("0"),
  root: z.string().optional().default(""),
  distributionLayer: z.string().optional().default("TREE"),
  proofs: z.array(z.string()).default([]),
  token: z.object({
    address: z.string(),
    chainId: z.number().int().positive(),
    symbol: z.string(),
    decimals: z.number().int().nonnegative(),
  }),
  breakdowns: z
    .array(
      z.object({
        reason: z.string().optional(),
        amount: z.string().optional(),
        claimed: z.string().optional(),
        pending: z.string().optional(),
        campaignId: z.string().optional(),
      }),
    )
    .optional()
    .default([]),
});

const merklChainRewardsSchema = z.array(
  z.object({
    chain: z.object({
      id: z.number().int().positive(),
      name: z.string().optional(),
    }),
    rewards: z.array(merklRewardItemSchema).default([]),
  }),
);

export interface UserMerklReward {
  chainId: number;
  chainName: string;
  recipient: Address;
  tokenAddress: Address;
  tokenSymbol: string;
  tokenDecimals: number;
  cumulativeAmount: bigint;
  claimedAmount: bigint;
  claimableAmount: bigint;
  pendingAmount: bigint;
  merkleRoot: string;
  proofs: Hex[];
  canClaimOnchain: boolean;
  campaignIds: string[];
}

export async function fetchUserMerklRewardsForChain(account: Address, chainId: number): Promise<UserMerklReward[]> {
  const normalizedUser = account.toLowerCase();
  const response = await fetch(`${MERKL_PROXY_PATH}?address=${normalizedUser}&chainId=${chainId}`);
  if (!response.ok) {
    throw new Error(`Merkl API returned ${response.status} for chain ${chainId}`);
  }
  const parsed = merklChainRewardsSchema.parse(await response.json());
  const items: UserMerklReward[] = [];

  for (const chainGroup of parsed) {
    if (chainGroup.chain.id !== chainId) continue;
    for (const r of chainGroup.rewards) {
      const recipient = getAddress(r.recipient);
      if (!isAddressEqual(recipient, getAddress(account))) continue;

      const cumulativeAmount = BigInt(r.amount || "0");
      const claimedAmount = BigInt(r.claimed || "0");
      const pendingAmount = BigInt(r.pending || "0");
      const claimableAmount = cumulativeAmount > claimedAmount ? cumulativeAmount - claimedAmount : 0n;
      const proofs = r.proofs.filter((p): p is Hex => /^0x[0-9a-fA-F]{64}$/.test(p));
      const canClaimOnchain =
        claimableAmount > 0n &&
        r.distributionLayer === "TREE" &&
        proofs.length > 0 &&
        /^0x[0-9a-fA-F]{64}$/.test(r.root);

      if (claimableAmount === 0n && pendingAmount === 0n) continue;

      items.push({
        chainId,
        chainName: chainGroup.chain.name ?? `Chain ${chainId}`,
        recipient,
        tokenAddress: getAddress(r.token.address),
        tokenSymbol: r.token.symbol,
        tokenDecimals: r.token.decimals,
        cumulativeAmount,
        claimedAmount,
        claimableAmount,
        pendingAmount,
        merkleRoot: r.root,
        proofs,
        canClaimOnchain,
        campaignIds: r.breakdowns.map((b) => b.campaignId).filter((id): id is string => Boolean(id)),
      });
    }
  }

  return items;
}

export async function fetchAllUserMerklRewards(
  account: Address,
  chainIds: readonly number[] = [42793, 8453, 1],
): Promise<UserMerklReward[]> {
  const results = await Promise.allSettled(chainIds.map((cid) => fetchUserMerklRewardsForChain(account, cid)));
  const merged: UserMerklReward[] = [];
  for (const res of results) {
    if (res.status === "fulfilled") {
      merged.push(...res.value);
    }
  }
  return merged;
}

export interface ExecuteMerklClaimParams {
  publicClient: PublicClient;
  walletClient: TxWalletClient;
  chainId: number;
  rewards: ReadonlyArray<UserMerklReward>;
  timeoutMs?: number;
  onProgress?: (progress: { phase: TxPhase; hash?: Hash | undefined }) => void;
}

export interface MerklClaimResult {
  hash: Hash;
  receipt: TransactionReceipt;
  claimedCount: number;
}

/**
 * Verifies the canonical Merkl Distributor bytecode on `chainId`, re-checks onchain `claimed(user, token)`
 * to eliminate stale API proofs, simulates `claim(...)`, signs, and waits for a confirmed receipt.
 */
export async function executeMerklClaim(params: ExecuteMerklClaimParams): Promise<MerklClaimResult> {
  const { publicClient, walletClient, chainId, onProgress } = params;
  const timeoutMs = params.timeoutMs ?? 120_000;
  const account = walletClient.account;

  const eligible = params.rewards.filter(
    (r) => r.chainId === chainId && r.canClaimOnchain && isAddressEqual(r.recipient, account.address),
  );
  if (eligible.length === 0) {
    throw new Error("No verified claimable Merkl rewards on this network.");
  }

  // 1. Verify Distributor contract bytecode exists on target chain.
  const distributorCode = await publicClient.getCode({ address: MERKL_DISTRIBUTOR_ADDRESS });
  if (!distributorCode || distributorCode === "0x") {
    throw new Error(`Merkl Distributor (${MERKL_DISTRIBUTOR_ADDRESS}) has no deployed bytecode on chain ${chainId}.`);
  }

  // 2. Re-read onchain `claimed(account, token)` to filter out rewards already claimed in a recent block.
  const verifiedRewards: UserMerklReward[] = [];
  for (const item of eligible) {
    const onchainClaim = await publicClient.readContract({
      address: MERKL_DISTRIBUTOR_ADDRESS,
      abi: merklDistributorAbi,
      functionName: "claimed",
      args: [account.address, item.tokenAddress],
    });
    if (item.cumulativeAmount > onchainClaim.amount) {
      verifiedRewards.push(item);
    }
  }

  if (verifiedRewards.length === 0) {
    throw new Error("All selected rewards have already been claimed onchain.");
  }

  const users = verifiedRewards.map((r) => r.recipient);
  const tokens = verifiedRewards.map((r) => r.tokenAddress);
  const amounts = verifiedRewards.map((r) => r.cumulativeAmount);
  const proofs = verifiedRewards.map((r) => r.proofs);

  onProgress?.({ phase: "simulating" });
  await assertChain(walletClient, chainId);
  const { request } = await publicClient.simulateContract({
    account,
    address: MERKL_DISTRIBUTOR_ADDRESS,
    abi: merklDistributorAbi,
    functionName: "claim",
    args: [users, tokens, amounts, proofs],
  });

  onProgress?.({ phase: "signing" });
  const gas = withGasMargin(await publicClient.estimateContractGas(request));
  const hash = await walletClient.writeContract({
    ...request,
    gas,
    chain: walletClient.chain ?? null,
  });

  onProgress?.({ phase: "pending", hash });
  const receipt = await waitForSuccess(publicClient, hash, timeoutMs);

  return {
    hash,
    receipt,
    claimedCount: verifiedRewards.length,
  };
}
