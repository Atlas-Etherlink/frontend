"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getAddress, type Hash } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import {
  classifyTxError,
  executeWithdraw,
  parseAmountInput,
  planWithdraw,
  previewWithdrawCall,
  readWithdrawContext,
  type ClassifiedTxError,
  type TxProgress,
} from "@/lib/vault-actions";
import type { VaultOpportunity } from "../types";
import { canWithdraw } from "../utils/risk";
import { useTxWallet } from "./useTxWallet";

export type WithdrawFlowStatus =
  | { kind: "idle" }
  | { kind: "running"; progress: TxProgress }
  | { kind: "success"; hash: Hash; full: boolean }
  | { kind: "error"; error: ClassifiedTxError };

/**
 * Withdraw state for one vault. Only reads or writes when the registry enables withdrawals for the vault
 * and the vault is on Tezos X mainnet.
 */
export function useWithdrawFlow(vault: VaultOpportunity) {
  const txWallet = useTxWallet();
  const { account } = txWallet;
  const queryClient = useQueryClient();
  const enabled = canWithdraw(vault) && vault.chain_id === ETHERLINK_CHAIN_ID;
  const vaultAddress = getAddress(vault.vault_address);

  const context = useQuery({
    queryKey: ["atlas", "withdraw-context", "v1", vault.chain_id, vaultAddress.toLowerCase(), account?.toLowerCase()],
    queryFn: () =>
      readWithdrawContext(getMainnetClient(), { vault: vaultAddress, account: account!, registryAsset: vault.asset?.address ?? null }),
    enabled: enabled && account !== undefined,
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 1,
  });

  const [input, setInputState] = useState("");
  const parsed = context.data ? parseAmountInput(input, context.data.assetDecimals) : null;
  const amount = parsed?.ok ? parsed.value : null;
  const plan = amount !== null && context.data ? planWithdraw(amount, context.data) : null;

  const call = plan?.ok ? plan.call : null;
  const preview = useQuery({
    queryKey: [
      "atlas",
      "withdraw-preview",
      "v1",
      vault.chain_id,
      vaultAddress.toLowerCase(),
      call?.fn,
      call ? (call.fn === "redeem" ? call.shares : call.assets).toString() : null,
    ],
    queryFn: () => previewWithdrawCall(getMainnetClient(), vaultAddress, call!),
    enabled: enabled && call !== null,
    staleTime: 15_000,
  });

  const [status, setStatus] = useState<WithdrawFlowStatus>({ kind: "idle" });
  const running = status.kind === "running";

  const switchNetwork = async () => {
    try {
      await txWallet.switchNetwork();
    } catch (error) {
      setStatus({ kind: "error", error: classifyTxError(error) });
    }
  };

  const submit = async () => {
    if (!account || !plan?.ok || running) return;
    setStatus({ kind: "running", progress: { step: plan.call.fn, phase: "simulating" } });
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
      const result = await executeWithdraw({
        publicClient: getMainnetClient(),
        walletClient,
        chainId: ETHERLINK_CHAIN_ID,
        vault: vaultAddress,
        call: plan.call,
        onProgress: (progress) => setStatus({ kind: "running", progress }),
      });
      await refresh();
      setStatus({ kind: "success", hash: result.hash, full: plan.full });
      setInputState("");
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
    wrongNetwork: txWallet.wrongNetwork,
    switchNetwork,
    context,
    input,
    setInput: (value: string) => {
      setInputState(value);
      if (!running) setStatus({ kind: "idle" });
    },
    parsed,
    plan,
    preview,
    status,
    submit,
  };
}
