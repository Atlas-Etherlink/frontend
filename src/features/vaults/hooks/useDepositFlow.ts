"use client";

import { usePrivy, useWallets, type ConnectedWallet } from "@privy-io/react-auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createWalletClient, custom, getAddress, type Address, type Hash } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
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

export type DepositFlowStatus =
  | { kind: "idle" }
  | { kind: "running"; progress: DepositProgress }
  | { kind: "success"; hash: Hash; amount: bigint }
  | { kind: "error"; error: ClassifiedTxError };

/** Privy reports chains as "eip155:42793". */
export function parseWalletChainId(chainId: string | undefined): number | undefined {
  if (!chainId) return undefined;
  const value = Number(chainId.split(":").pop());
  return Number.isInteger(value) ? value : undefined;
}

function pickWallet(wallets: ConnectedWallet[], preferred: string | undefined): ConnectedWallet | undefined {
  if (preferred) {
    const match = wallets.find((w) => w.address.toLowerCase() === preferred.toLowerCase());
    if (match) return match;
  }
  return wallets[0];
}

/**
 * Deposit state for one vault. Only reads or writes when the registry enables deposits for the vault
 * and the vault is on Tezos X mainnet.
 */
export function useDepositFlow(vault: VaultOpportunity) {
  const { ready, authenticated, login, user } = usePrivy();
  const { wallets } = useWallets();
  const queryClient = useQueryClient();
  const wallet = authenticated ? pickWallet(wallets, user?.wallet?.address) : undefined;
  const account: Address | undefined = wallet ? getAddress(wallet.address) : undefined;
  const walletChainId = parseWalletChainId(wallet?.chainId);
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
    if (!wallet) return;
    try {
      await wallet.switchChain(ETHERLINK_CHAIN_ID);
    } catch (error) {
      setStatus({ kind: "error", error: classifyTxError(error) });
    }
  };

  const submit = async () => {
    if (!wallet || !account || !context.data || amount === null || !plan?.ok || !acknowledged || running) return;
    setStatus({ kind: "running", progress: { step: plan.needsApproval ? "approve" : "deposit", phase: "simulating" } });
    try {
      const provider = await wallet.getEthereumProvider();
      const walletClient = createWalletClient({ account, chain: etherlinkMainnet, transport: custom(provider) });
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
      setStatus({ kind: "success", hash: result.depositHash, amount });
      setInput("");
    } catch (error) {
      setStatus({ kind: "error", error: classifyTxError(error) });
    } finally {
      // Refresh balances, allowance, shares, and vault state whatever happened: an approval may have landed.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["atlas", "deposit-context"] }),
        queryClient.invalidateQueries({ queryKey: ["atlas", "vault-onchain"] }),
      ]);
    }
  };

  return {
    enabled,
    ready,
    authenticated,
    login,
    account,
    wrongNetwork: walletChainId !== undefined && walletChainId !== ETHERLINK_CHAIN_ID,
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
  };
}
