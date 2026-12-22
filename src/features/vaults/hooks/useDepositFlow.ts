"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getAddress, type Hash } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import {
  classifyTxError,
  executeDeposit,
  hasAcknowledged,
  parseAmountInput,
  planDeposit,
  previewDepositShares,
  readDepositContext,
  recordAcknowledgement,
  type ClassifiedTxError,
  type DepositProgress,
} from "@/lib/vault-actions";
import type { VaultOpportunity } from "../types";
import { canDeposit } from "../utils/risk";
import { useTxWallet } from "./useTxWallet";

export type DepositFlowStatus =
  | { kind: "idle" }
  | { kind: "running"; progress: DepositProgress }
  | { kind: "success"; hash: Hash; amount: bigint }
  | { kind: "error"; error: ClassifiedTxError };

/**
 * Deposit state for one vault. Only reads or writes when the registry enables deposits for the vault
 * and the vault is on Tezos X mainnet.
 */
export function useDepositFlow(vault: VaultOpportunity) {
  const txWallet = useTxWallet();
  const { account } = txWallet;
  const queryClient = useQueryClient();
  const enabled = canDeposit(vault) && vault.chain_id === ETHERLINK_CHAIN_ID;
  const vaultAddress = getAddress(vault.vault_address);

  const contextKey = ["atlas", "deposit-context", "v1", vault.chain_id, vaultAddress.toLowerCase(), account?.toLowerCase()];
  const context = useQuery({
    queryKey: contextKey,
    queryFn: () =>
      readDepositContext(getMainnetClient(), { vault: vaultAddress, account: account!, registryAsset: vault.asset?.address ?? null }),
    enabled: enabled && account !== undefined,
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 1,
  });

  const [input, setInput] = useState("");
  const parsed = context.data ? parseAmountInput(input, context.data.assetDecimals) : null;
  const amount = parsed?.ok ? parsed.value : null;
  const plan = amount !== null && context.data ? planDeposit(amount, context.data) : null;

  const preview = useQuery({
    queryKey: ["atlas", "deposit-preview", "v1", vault.chain_id, vaultAddress.toLowerCase(), amount?.toString()],
    queryFn: () => previewDepositShares(getMainnetClient(), vaultAddress, amount!),
    enabled: enabled && plan?.ok === true,
    staleTime: 15_000,
  });

  // Accounts acknowledged in this session, on top of what this browser stored earlier.
  const [acknowledgedNow, setAcknowledgedNow] = useState<string | null>(null);
  const acknowledged =
    account !== undefined && (acknowledgedNow === account.toLowerCase() || hasAcknowledged(account));
  const acknowledge = () => {
    if (!account) return;
    recordAcknowledgement(account);
    setAcknowledgedNow(account.toLowerCase());
  };

  const [status, setStatus] = useState<DepositFlowStatus>({ kind: "idle" });
  const running = status.kind === "running";

  const switchNetwork = async () => {
    try {
      await txWallet.switchNetwork();
    } catch (error) {
      setStatus({ kind: "error", error: classifyTxError(error) });
    }
  };

  const submit = async () => {
    if (!account || !context.data || amount === null || !plan?.ok || !acknowledged || running) return;
    setStatus({ kind: "running", progress: { step: plan.needsApproval ? "approve" : "deposit", phase: "simulating" } });
    // Re-read balances, allowance, position, and vault state before reporting the outcome, so the
    // form never offers an action based on pre-transaction values. Done on failure too: an approval
    // or a replaced transaction may have landed.
    const refresh = () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["atlas", "deposit-context"] }),
        queryClient.invalidateQueries({ queryKey: ["atlas", "withdraw-context"] }),
        queryClient.invalidateQueries({ queryKey: ["atlas", "vault-onchain"] }),
      ]).catch(() => undefined);
    try {
      const walletClient = await txWallet.getWalletClient();
      const result = await executeDeposit({
        publicClient: getMainnetClient(),
        walletClient,
        chainId: ETHERLINK_CHAIN_ID,
        vault: vaultAddress,
        asset: context.data.asset,
        amount,
        needsApproval: plan.needsApproval,
        onProgress: (progress) => setStatus({ kind: "running", progress }),
      });
      await refresh();
      setStatus({ kind: "success", hash: result.depositHash, amount });
      setInput("");
    } catch (error) {
      await refresh();
      setStatus({ kind: "error", error: classifyTxError(error) });
    }
  };


  return {
    enabled,
    ready: txWallet.ready,
    authenticated: txWallet.authenticated,
    login: txWallet.login,
    account,
    // Deposit actions auto-switch the connected wallet to Tezos X inside getWalletClient().
    wrongNetwork: false,
    switchNetwork,
    context,
    input,
    setInput: (value: string) => {
      setInput(value);
      if (status.kind !== "running") setStatus({ kind: "idle" });
    },
    parsed,
    plan,
    preview,
    acknowledged,
    acknowledge,
    status,
    submit,
    getWalletClient: () => txWallet.getWalletClient(),
  };
}
