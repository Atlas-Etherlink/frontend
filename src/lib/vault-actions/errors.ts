import {
  BaseError,
  ContractFunctionRevertedError,
  InsufficientFundsError,
  UserRejectedRequestError,
  WaitForTransactionReceiptTimeoutError,
  type Hash,
} from "viem";

export class WrongNetworkError extends Error {
  constructor(
    readonly actualChainId: number,
    readonly expectedChainId: number,
  ) {
    super(`Wallet is on chain ${actualChainId}, expected ${expectedChainId}.`);
    this.name = "WrongNetworkError";
  }
}

export class ReplacedTransactionError extends Error {
  constructor(
    readonly reason: "cancelled" | "replaced",
    readonly replacementHash: Hash,
  ) {
    super(`Transaction was ${reason} by ${replacementHash}.`);
    this.name = "ReplacedTransactionError";
  }
}

export class RevertedReceiptError extends Error {
  constructor(readonly hash: Hash) {
    super(`Transaction ${hash} reverted on chain.`);
    this.name = "RevertedReceiptError";
  }
}

export class AssetMismatchError extends Error {
  constructor(
    readonly registryAsset: string,
    readonly onchainAsset: string,
  ) {
    super(`Registry asset ${registryAsset} does not match the vault's asset() ${onchainAsset}.`);
    this.name = "AssetMismatchError";
  }
}

export type TxErrorKind =
  | "rejected"
  | "reverted"
  | "simulation-failed"
  | "timeout"
  | "replaced"
  | "wrong-network"
  | "insufficient-gas"
  | "asset-mismatch"
  | "unknown";

export interface ClassifiedTxError {
  kind: TxErrorKind;
  message: string;
  hash?: Hash;
}

function isUserRejection(error: unknown): boolean {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) return true;
  }
  // Some wallets throw a plain EIP-1193 error instead of a viem error.
  const code = (error as { code?: unknown } | null)?.code;
  return code === 4001 || code === "ACTION_REJECTED";
}

/** Maps any wallet, RPC, or receipt failure to a user-facing state. Never claims success. */
export function classifyTxError(error: unknown): ClassifiedTxError {
  if (isUserRejection(error)) {
    return { kind: "rejected", message: "You rejected the request in your wallet. Nothing was sent." };
  }
  if (error instanceof WrongNetworkError) {
    return { kind: "wrong-network", message: "Your wallet is on another network. Switch to Tezos X mainnet and try again." };
  }
  if (error instanceof AssetMismatchError) {
    return {
      kind: "asset-mismatch",
      message: "This vault's on-chain asset doesn't match the Atlas registry. Deposits are blocked for safety.",
    };
  }
  if (error instanceof ReplacedTransactionError) {
    return {
      kind: "replaced",
      message:
        error.reason === "cancelled"
          ? "The transaction was cancelled in your wallet."
          : "The transaction was replaced by a different one in your wallet. Check your wallet before retrying.",
      hash: error.replacementHash,
    };
  }
  if (error instanceof RevertedReceiptError) {
    return { kind: "reverted", message: "The transaction failed on chain. Your funds stayed in your wallet.", hash: error.hash };
  }
  if (error instanceof WaitForTransactionReceiptTimeoutError) {
    return {
      kind: "timeout",
      message: "No confirmation yet. The transaction may still land. Check the explorer before trying again.",
    };
  }
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof InsufficientFundsError)) {
      return { kind: "insufficient-gas", message: "Not enough XTZ to pay the network fee." };
    }
    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const reason = revert.data?.errorName ?? revert.reason;
      return {
        kind: "simulation-failed",
        message: `The simulation failed, so nothing was sent${reason ? ` (${reason})` : ""}.`,
      };
    }
    return { kind: "unknown", message: error.shortMessage };
  }
  return { kind: "unknown", message: "Something went wrong. Nothing is confirmed. Check your wallet and the explorer." };
}
