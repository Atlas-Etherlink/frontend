import type { Account, Chain, Hash, PublicClient, TransactionReceipt, Transport, WalletClient } from "viem";
import { ReplacedTransactionError, RevertedReceiptError, WrongNetworkError } from "./errors";

export type TxWalletClient = WalletClient<Transport, Chain | undefined, Account>;
export type TxStep = "approve" | "deposit" | "withdraw" | "redeem";
export type TxPhase = "simulating" | "signing" | "pending";

export interface TxProgress {
  step: TxStep;
  phase: TxPhase;
  hash?: Hash;
}

/** Throws before any signature request when the wallet is on another chain. */
export async function assertChain(walletClient: TxWalletClient, chainId: number): Promise<void> {
  const actual = await walletClient.getChainId();
  if (actual !== chainId) throw new WrongNetworkError(actual, chainId);
}

/**
 * Resolves only for a successful receipt of this call. A repriced (sped-up) transaction is the same
 * call with more gas and counts; a cancelled or replaced one throws. A revert throws.
 */
export async function waitForSuccess(publicClient: PublicClient, hash: Hash, timeoutMs: number): Promise<TransactionReceipt> {
  let replacement: { reason: "cancelled" | "replaced" | "repriced"; hash: Hash } | undefined;
  const receipt = await publicClient.waitForTransactionReceipt({
    hash,
    timeout: timeoutMs,
    onReplaced: (r) => {
      replacement = { reason: r.reason, hash: r.transaction.hash };
    },
  });
  if (replacement && replacement.reason !== "repriced") {
    throw new ReplacedTransactionError(replacement.reason, replacement.hash);
  }
  if (receipt.status !== "success") throw new RevertedReceiptError(receipt.transactionHash);
  return receipt;
}

/**
 * Gas limit sent with every write: the node's estimate plus 30%. An estimate is taken against one block,
 * and a vault accrues interest on each call, so execution can cost more than estimated. Seen on a mainnet
 * fork: a MetaMorpho withdraw sent with the bare estimate ran out of gas in its final USDC transfer.
 * Unused gas isn't charged.
 */
export function withGasMargin(estimate: bigint): bigint {
  return (estimate * 130n) / 100n;
}
