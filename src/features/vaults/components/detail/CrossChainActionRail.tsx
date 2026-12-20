"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { erc20Abi, formatUnits, getAddress, type Address } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import {
  chainDisplayName,
  TEZOS_X_DEFAULT_DEPOSIT_TOKEN,
  type TezosXDepositToken,
} from "@/lib/chain-config/chains";
import { explorerTxUrl } from "@/lib/chain-config/explorer";
import { getMainnetClient, getPublicClientForChain } from "@/lib/chain-config/public-client";
import {
  CROSS_CHAIN_UNREVIEWED_POINTS,
  executeCrossChainIntentDeposit,
  fetchCrossChainIntentQuote,
  hasAcknowledgedCrossChain,
  recordCrossChainAcknowledgement,
} from "@/lib/cross-chain";
import { morphoV2Adapter, type MorphoV2VaultDetail } from "@/lib/protocol-adapters";
import { formatApy } from "@/lib/utils/formatters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { parseAmountInput } from "@/lib/vault-actions/amount";
import { classifyTxError } from "@/lib/vault-actions/errors";
import { withdrawableNow } from "@/lib/vault-actions/withdraw";
import { useTezosWalletTokens } from "../../hooks/useTezosWalletTokens";
import { useTxWallet } from "../../hooks/useTxWallet";
import type { VaultOpportunity } from "../../types";
import { TezosTokenSelector } from "./TezosTokenSelector";

type Tab = "deposit" | "withdraw";
type DepositRouteMode = "cross_chain_intent" | "direct_target_chain";

interface PendingModal {
  kind: "deposit" | "withdraw" | "redeem";
}

export function CrossChainActionRail({
  vault,
  v2Detail,
}: {
  vault: VaultOpportunity;
  v2Detail?: MorphoV2VaultDetail | undefined;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("deposit");
  const isUsdcAsset = (vault.asset?.symbol ?? "").toUpperCase() === "USDC";
  // Default silently to Tezos X 1-click for USDC vaults; direct fallback lives inside the confirmation modal if solver liquidity is offline.
  const [routeMode, setRouteMode] = useState<DepositRouteMode>(
    isUsdcAsset ? "cross_chain_intent" : "direct_target_chain",
  );
  const [selectedToken, setSelectedToken] = useState<TezosXDepositToken>(TEZOS_X_DEFAULT_DEPOSIT_TOKEN);
  const [amountInput, setAmountInput] = useState("");
  const [modal, setModal] = useState<PendingModal | null>(null);
  const [ackChecked, setAckChecked] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receiptInfo, setReceiptInfo] = useState<{ chainId: number; hash: string; summary: string; showBridgeBack?: boolean } | null>(null);
  const tabsId = useId();

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyMessage) setModal(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, busyMessage]);

  const activeChainId = tab === "deposit" && routeMode === "cross_chain_intent" ? ETHERLINK_CHAIN_ID : vault.chain_id;
  const wallet = useTxWallet(activeChainId);
  const account = wallet.account;
  const alreadyAcked = account ? hasAcknowledgedCrossChain(account) : false;

  const destDecimals = vault.asset?.decimals ?? 6;
  const destSymbol = vault.asset?.symbol ?? "Asset";
  const destAssetAddr = (v2Detail?.assetAddress ?? (vault.asset?.address ? getAddress(vault.asset.address) : null)) as Address | null;
  const destVaultAddr = getAddress(vault.vault_address);
  const targetChainLabel = chainDisplayName(vault.chain_id);

  const parsedAmount = parseAmountInput(amountInput, destDecimals);
  const validAmount = parsedAmount.ok ? parsedAmount.value : null;
  const typedFloat = validAmount ? Number(formatUnits(validAmount, destDecimals)) : null;

  const perfFee = v2Detail?.performanceFeeRatio ?? vault.metrics.performance_fee ?? null;
  const mgmtFee = v2Detail?.managementFeeRatio ?? vault.metrics.management_fee ?? null;
  const netApy = vault.metrics.net_apy ?? vault.metrics.native_apy ?? null;

  const walletTokensQuery = useTezosWalletTokens(tab === "deposit" && routeMode === "cross_chain_intent" ? account : null);
  const selectedBalance =
    walletTokensQuery.data?.find((entry) => entry.token.symbol === selectedToken.symbol)?.balance ?? undefined;
  const maxOriginSpendable =
    selectedBalance === undefined
      ? undefined
      : selectedToken.isNative && selectedBalance > 20_000_000_000_000_000n
        ? selectedBalance - 20_000_000_000_000_000n
        : selectedBalance;
  const originIsDirectUsdc = selectedToken.symbol === "USDC" && !selectedToken.isNative;

  const quoteQuery = useQuery({
    queryKey: [
      "atlas",
      "cross-chain-quote",
      account?.toLowerCase(),
      vault.chain_id,
      destVaultAddr,
      destAssetAddr,
      selectedToken.symbol,
      validAmount?.toString() ?? "0",
    ],
    enabled:
      Boolean(account) &&
      Boolean(destAssetAddr) &&
      tab === "deposit" &&
      routeMode === "cross_chain_intent" &&
      validAmount !== null &&
      modal?.kind === "deposit",
    staleTime: 20_000,
    retry: 0,
    queryFn: () =>
      fetchCrossChainIntentQuote({
        account: account!,
        destinationChainId: vault.chain_id,
        destinationVault: destVaultAddr,
        destinationAsset: destAssetAddr!,
        destinationDepositAmount: validAmount!,
        originPublicClient: getMainnetClient(),
        originToken: selectedToken,
      }),
  });

  const directDepositCtxQuery = useQuery({
    queryKey: ["atlas", "v2-deposit-ctx", vault.chain_id, destVaultAddr, account?.toLowerCase()],
    enabled: Boolean(account) && tab === "deposit" && routeMode === "direct_target_chain",
    staleTime: 15_000,
    queryFn: () => morphoV2Adapter.readDepositContext(vault.chain_id, destVaultAddr, account!, vault.asset?.address ?? null),
  });

  const withdrawCtxQuery = useQuery({
    queryKey: [
      "atlas",
      "v2-withdraw-ctx",
      vault.chain_id,
      destVaultAddr,
      account?.toLowerCase(),
      v2Detail?.withdrawableAssets?.toString() ?? "auto",
    ],
    enabled: Boolean(account) && tab === "withdraw",
    staleTime: 15_000,
    queryFn: () =>
      morphoV2Adapter.readWithdrawContext(
        vault.chain_id,
        destVaultAddr,
        account!,
        vault.asset?.address ?? null,
        v2Detail?.withdrawableAssets ?? null,
      ),
  });

  const solverSpreadRaw =
    quoteQuery.data && quoteQuery.data.originAmountIn > quoteQuery.data.destinationDepositAmount
      ? quoteQuery.data.originAmountIn - quoteQuery.data.destinationDepositAmount
      : null;
  const solverSpreadPct =
    solverSpreadRaw && quoteQuery.data && quoteQuery.data.destinationDepositAmount > 0n
      ? (Number(solverSpreadRaw) / Number(quoteQuery.data.destinationDepositAmount)) * 100
      : null;

  const isEthereumSmallDeposit = vault.chain_id === 1 && typedFloat !== null && typedFloat > 0 && typedFloat < 500;
  const estAnnualNetTokens = typedFloat !== null && netApy !== null ? typedFloat * netApy : null;
  const wCtx = withdrawCtxQuery.data;
  const maxExitNow = wCtx ? withdrawableNow(wCtx) : 0n;
  const activeDepositBalance =
    routeMode === "cross_chain_intent" ? selectedBalance : directDepositCtxQuery.data?.assetBalance;
  const activeDepositDecimals =
    routeMode === "cross_chain_intent" ? selectedToken.decimals : (directDepositCtxQuery.data?.assetDecimals ?? destDecimals);
  const activeDepositSymbol = routeMode === "cross_chain_intent" ? selectedToken.symbol : destSymbol;
  void erc20Abi;

  const feeSummaryLabel =
    perfFee !== null && mgmtFee !== null
      ? `${(perfFee * 100).toFixed(perfFee % 0.01 === 0 ? 0 : 1)}% perf · ${(mgmtFee * 100).toFixed(mgmtFee === 0 ? 0 : 2)}% mgmt`
      : perfFee !== null
        ? `${(perfFee * 100).toFixed(perfFee % 0.01 === 0 ? 0 : 1)}% perf`
        : "—";

  const requireAckOrRecord = (): boolean => {
    if (!account) return false;
    if (alreadyAcked) return true;
    if (!ackChecked) {
      setErrorMessage("Please confirm the disclosure checkbox before signing.");
      return false;
    }
    recordCrossChainAcknowledgement(account);
    return true;
  };

  const handleCrossChainDeposit = async () => {
    if (!account || !quoteQuery.data) return;
    if (!requireAckOrRecord()) return;
    setErrorMessage(null);
    setReceiptInfo(null);
    try {
      if (wallet.wrongNetwork) {
        setBusyMessage("Switching to Tezos X…");
        await wallet.switchNetwork(ETHERLINK_CHAIN_ID);
      }
      const walletClient = await wallet.getWalletClient(ETHERLINK_CHAIN_ID);
      const res = await executeCrossChainIntentDeposit({
        originPublicClient: getMainnetClient(),
        destinationPublicClient: getPublicClientForChain(vault.chain_id),
        walletClient,
        quote: quoteQuery.data,
        onProgress: (p) => {
          const label = p.step === "approve" ? "USDC approval" : "deposit";
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label}…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in wallet…`);
          if (p.phase === "pending") setBusyMessage("Waiting for confirmation…");
        },
      });
      setAmountInput("");
      setModal(null);
      setReceiptInfo({
        chainId: ETHERLINK_CHAIN_ID,
        hash: res.originTxHash,
        summary: `Submitted via ${res.provider.toUpperCase()}. Shares mint on ${targetChainLabel}.`,
      });
      await queryClient.invalidateQueries({ queryKey: ["atlas"] });
    } catch (err) {
      setErrorMessage(classifyTxError(err).message);
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDirectTargetDeposit = async () => {
    if (!account || !validAmount || !directDepositCtxQuery.data) return;
    if (directDepositCtxQuery.data.isDepositGated) {
      setErrorMessage("This vault enforces an on-chain KYC/permission gate.");
      return;
    }
    if (!requireAckOrRecord()) return;
    setErrorMessage(null);
    setReceiptInfo(null);
    const ctx = directDepositCtxQuery.data;
    if (validAmount > ctx.assetBalance) {
      setErrorMessage(`Insufficient ${ctx.assetSymbol} balance on ${targetChainLabel}.`);
      return;
    }
    try {
      if (wallet.wrongNetwork) {
        setBusyMessage(`Switching to ${targetChainLabel}…`);
        await wallet.switchNetwork(vault.chain_id);
      }
      const walletClient = await wallet.getWalletClient(vault.chain_id);
      const res = await morphoV2Adapter.executeDeposit({
        publicClient: getPublicClientForChain(vault.chain_id),
        walletClient,
        chainId: vault.chain_id,
        vault: destVaultAddr,
        asset: ctx.asset,
        amount: validAmount,
        needsApproval: ctx.allowance < validAmount,
        onProgress: (p) => {
          const label = p.step === "approve" ? `${ctx.assetSymbol} approval` : "deposit";
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label}…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in wallet…`);
          if (p.phase === "pending") setBusyMessage("Waiting for confirmation…");
        },
      });
      setAmountInput("");
      setModal(null);
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.depositHash,
        summary: `Deposited into vault on ${targetChainLabel}.`,
      });
      await queryClient.invalidateQueries({ queryKey: ["atlas"] });
    } catch (err) {
      setErrorMessage(classifyTxError(err).message);
    } finally {
      setBusyMessage(null);
    }
  };

  const handleTargetWithdraw = async (fullExit = false) => {
    if (!account || !withdrawCtxQuery.data) return;
    setErrorMessage(null);
    setReceiptInfo(null);
    const ctx = withdrawCtxQuery.data;
    const targetAssets = fullExit ? ctx.positionAssets : validAmount;
    if (!targetAssets || targetAssets <= 0n) {
      setErrorMessage("Enter a valid withdrawal amount.");
      return;
    }
    const plan = morphoV2Adapter.planWithdraw(targetAssets, ctx);
    if (!plan.ok) {
      setErrorMessage(
        plan.issue === "no-position"
          ? "No active position in this vault."
          : plan.issue === "exceeds-liquidity"
            ? "Amount exceeds withdrawable liquidity."
            : "Amount exceeds your position.",
      );
      return;
    }
    try {
      if (wallet.wrongNetwork) {
        setBusyMessage(`Switching to ${targetChainLabel}…`);
        await wallet.switchNetwork(vault.chain_id);
      }
      const walletClient = await wallet.getWalletClient(vault.chain_id);
      const res = await morphoV2Adapter.executeWithdraw({
        publicClient: getPublicClientForChain(vault.chain_id),
        walletClient,
        chainId: vault.chain_id,
        vault: destVaultAddr,
        call: plan.call,
        onProgress: (p) => {
          if (p.phase === "simulating") setBusyMessage("Simulating withdrawal…");
          if (p.phase === "signing") setBusyMessage("Confirm withdrawal in wallet…");
          if (p.phase === "pending") setBusyMessage("Waiting for confirmation…");
        },
      });
      setAmountInput("");
      setModal(null);
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.hash,
        summary: plan.full
          ? `Redeemed all shares on ${targetChainLabel}.`
          : `Withdrew ${destSymbol} on ${targetChainLabel}.`,
        showBridgeBack: true,
      });
      await queryClient.invalidateQueries({ queryKey: ["atlas"] });
    } catch (err) {
      setErrorMessage(classifyTxError(err).message);
    } finally {
      setBusyMessage(null);
    }
  };

  const openModal = (kind: PendingModal["kind"]) => {
    setErrorMessage(null);
    setModal({ kind });
  };

  const modalContent =
    typeof document !== "undefined" && modal
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${tabsId}-modal-title`}
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
            onClick={() => {
              if (!busyMessage) setModal(null);
            }}
          >
            <div
              className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-popover space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 id={`${tabsId}-modal-title`} className="text-base font-semibold text-primary">
                  {modal.kind === "deposit" ? "Review Deposit & Fees" : "Review Withdrawal & Fees"}
                </h2>
                <button
                  type="button"
                  disabled={Boolean(busyMessage)}
                  onClick={() => setModal(null)}
                  aria-label="Close modal"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-secondary hover:bg-surface-muted hover:text-primary cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3.5 py-2.5 text-sm">
                <span className="text-secondary">
                  {modal.kind === "deposit" ? "Deposit" : modal.kind === "redeem" ? "Full exit" : "Withdraw"}
                </span>
                <span className="font-semibold text-primary tabular-nums">
                  {modal.kind === "redeem" && wCtx
                    ? formatTokenAmount(wCtx.positionAssets, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false })
                    : `${amountInput || "0"} ${destSymbol}`}
                </span>
              </div>

              {/* Crisp 4-Layer Cross-Chain & Vault Fee Breakdown */}
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-secondary">
                    {modal.kind === "deposit" && routeMode === "cross_chain_intent"
                      ? "Tezos X gas"
                      : `${targetChainLabel} gas`}
                  </dt>
                  <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                    {modal.kind === "deposit" && routeMode === "cross_chain_intent"
                      ? "< 0.01 XTZ (< $0.01)"
                      : vault.chain_id === 8453
                        ? "~$0.01 – $0.03"
                        : "~$1.50 – $6.00"}
                  </dd>
                </div>

                {modal.kind === "deposit" && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-secondary">Bridge / solver fee</dt>
                    <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                      {routeMode === "cross_chain_intent" ? (
                        !account ? (
                          "Quoted on connect"
                        ) : quoteQuery.isLoading ? (
                          "Quoting…"
                        ) : quoteQuery.data ? (
                          `${quoteQuery.data.estimatedFeeUsd ? `$${quoteQuery.data.estimatedFeeUsd}` : "Included"}${
                            solverSpreadPct !== null ? ` · ${solverSpreadPct.toFixed(2)}%` : ""
                          }`
                        ) : (
                          "Unavailable"
                        )
                      ) : (
                        "$0 direct"
                      )}
                    </dd>
                  </div>
                )}

                {modal.kind === "deposit" && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-secondary">{targetChainLabel} exit gas</dt>
                    <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                      {vault.chain_id === 8453 ? "~$0.01 – $0.03" : "~$1.50 – $6.00"}
                    </dd>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <dt className="text-secondary">Vault fee</dt>
                  <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                    {feeSummaryLabel}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-2.5">
                  <dt className="font-medium text-primary">Atlas fee</dt>
                  <dd className="whitespace-nowrap font-mono font-semibold text-primary tabular-nums">0%</dd>
                </div>

                {modal.kind === "deposit" && (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="font-medium text-primary">Net APY</dt>
                      <dd className="whitespace-nowrap font-mono font-semibold text-primary tabular-nums">
                        {formatApy(netApy)}
                      </dd>
                    </div>
                    {estAnnualNetTokens !== null && estAnnualNetTokens > 0 && (
                      <div className="flex items-center justify-between gap-3 rounded-md bg-surface-muted px-2.5 py-1.5">
                        <dt className="text-secondary">Est. yield (1 yr / 1 mo)</dt>
                        <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                          +{estAnnualNetTokens.toFixed(2)} / +{(estAnnualNetTokens / 12).toFixed(2)} {destSymbol}
                        </dd>
                      </div>
                    )}
                  </>
                )}
              </dl>

              {modal.kind === "deposit" && isEthereumSmallDeposit && (
                <p role="note" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  Ethereum exit gas (~$1.50–$6.00) is high relative to deposits under 500 {destSymbol}.
                </p>
              )}

              {/* Solver fallback inside modal if Tezos X 1-click quote is unavailable */}
              {modal.kind === "deposit" && routeMode === "cross_chain_intent" && quoteQuery.isError && account && (
                <div className="rounded-md border border-border bg-surface-muted p-3 text-xs space-y-2">
                  <p className="text-secondary">
                    1-click solver liquidity from Tezos X to {targetChainLabel} is offline. Bridge via{" "}
                    <a
                      href="https://bridge.etherlink.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary underline"
                    >
                      Etherlink Bridge ↗
                    </a>{" "}
                    or deposit directly on {targetChainLabel}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRouteMode("direct_target_chain")}
                    className="h-9 w-full rounded-md border border-border bg-surface text-xs font-medium text-primary hover:bg-surface-hover cursor-pointer"
                  >
                    Switch to Direct Deposit on {targetChainLabel}
                  </button>
                </div>
              )}

              {modal.kind === "deposit" && !alreadyAcked && account && (
                <label className="flex items-start gap-2 rounded-md border border-border-subtle bg-surface-muted/60 p-3 text-xs text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackChecked}
                    onChange={(e) => setAckChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span>
                    {CROSS_CHAIN_UNREVIEWED_POINTS[0]} I understand cross-chain fees and non-custodial risks.
                  </span>
                </label>
              )}

              {errorMessage && (
                <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                  {errorMessage}
                </p>
              )}

              {!account ? (
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    wallet.login();
                  }}
                  className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover cursor-pointer"
                >
                  Connect wallet to continue
                </button>
              ) : modal.kind === "deposit" ? (
                routeMode === "cross_chain_intent" ? (
                  <button
                    type="button"
                    disabled={Boolean(busyMessage) || !quoteQuery.data || (!alreadyAcked && !ackChecked)}
                    onClick={() => void handleCrossChainDeposit()}
                    className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                  >
                    {busyMessage ? busyMessage : wallet.wrongNetwork ? "Switch to Tezos X & Sign" : "Confirm & Deposit"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      Boolean(busyMessage) ||
                      Boolean(directDepositCtxQuery.data?.isDepositGated) ||
                      (!alreadyAcked && !ackChecked)
                    }
                    onClick={() => void handleDirectTargetDeposit()}
                    className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                  >
                    {busyMessage
                      ? busyMessage
                      : wallet.wrongNetwork
                        ? `Switch to ${targetChainLabel} & Sign`
                        : "Confirm & Deposit"}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={Boolean(busyMessage)}
                  onClick={() => void handleTargetWithdraw(modal.kind === "redeem")}
                  className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                >
                  {busyMessage
                    ? busyMessage
                    : wallet.wrongNetwork
                      ? `Switch to ${targetChainLabel} & Sign`
                      : modal.kind === "redeem"
                        ? "Confirm Full Exit"
                        : "Confirm & Withdraw"}
                </button>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <aside aria-label="Vault actions" className="space-y-3 lg:sticky lg:top-20">
      <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div role="tablist" aria-label="Vault action" className="flex border-b border-border-subtle">
          {(["deposit", "withdraw"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`${tabsId}-${t}`}
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                setErrorMessage(null);
                setReceiptInfo(null);
              }}
              className={`-mb-px flex-1 border-b-2 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer ${
                tab === t ? "border-primary text-primary" : "border-transparent text-secondary hover:text-primary"
              }`}
            >
              {t === "deposit" ? "Deposit" : "Withdraw"}
            </button>
          ))}
        </div>

        {tab === "deposit" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <label htmlFor={`${tabsId}-amount`} className="font-medium text-primary">
                  Amount ({destSymbol})
                </label>
                {activeDepositBalance !== undefined && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span>
                      {formatTokenAmount(
                        activeDepositBalance,
                        activeDepositDecimals,
                        activeDepositSymbol,
                        { compact: false },
                      )}
                    </span>
                    {activeDepositBalance > 0n && (
                      <button
                        type="button"
                        onClick={() => {
                          const maxVal =
                            routeMode === "cross_chain_intent" && originIsDirectUsdc
                              ? activeDepositBalance
                              : routeMode === "cross_chain_intent" && maxOriginSpendable !== undefined
                                ? maxOriginSpendable
                                : activeDepositBalance;
                          if (routeMode !== "cross_chain_intent" || originIsDirectUsdc) {
                            setAmountInput(formatUnits(maxVal, activeDepositDecimals));
                          }
                        }}
                        className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface-hover cursor-pointer"
                      >
                        Max
                      </button>
                    )}
                  </span>
                )}
              </div>
              <div className="flex h-12 items-center gap-2 rounded-lg border border-border bg-surface px-3 transition-colors duration-150 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
                <input
                  id={`${tabsId}-amount`}
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0.00"
                  className="min-w-0 flex-1 bg-transparent text-base font-medium text-primary tabular-nums outline-none"
                />
                {routeMode === "cross_chain_intent" && isUsdcAsset && (
                  <TezosTokenSelector
                    selected={selectedToken}
                    balances={walletTokensQuery.data}
                    onSelect={(token) => {
                      setSelectedToken(token);
                      setErrorMessage(null);
                    }}
                  />
                )}
              </div>
              {routeMode === "cross_chain_intent" && !originIsDirectUsdc && (
                <p className="text-[11px] text-secondary">
                  Swaps {selectedToken.symbol} → {destSymbol} via LI.FI before depositing.
                </p>
              )}
            </div>

            {directDepositCtxQuery.data?.isDepositGated && (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                Public deposits are disabled by this vault&apos;s permission gate.
              </p>
            )}

            <button
              type="button"
              disabled={!validAmount && Boolean(account)}
              onClick={() => {
                if (!validAmount) {
                  if (!account) wallet.login();
                  return;
                }
                openModal("deposit");
              }}
              className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
            >
              {validAmount ? "Deposit" : account ? "Enter amount" : "Connect wallet"}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {wCtx && (
              <div className="flex items-center justify-between text-xs text-secondary">
                <span>Position</span>
                <span className="font-mono font-medium text-primary tabular-nums">
                  {formatTokenAmount(wCtx.positionAssets, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false })}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <label htmlFor={`${tabsId}-withdraw`} className="font-medium text-primary">
                  Amount ({destSymbol})
                </label>
                {wCtx && maxExitNow > 0n && (
                  <button
                    type="button"
                    onClick={() => setAmountInput(formatUnits(maxExitNow, wCtx.assetDecimals))}
                    className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface-hover cursor-pointer"
                  >
                    Max
                  </button>
                )}
              </div>
              <input
                id={`${tabsId}-withdraw`}
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="h-12 w-full rounded-lg border border-border bg-surface px-3.5 text-base font-medium text-primary tabular-nums outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
            </div>

            {!account ? (
              <button
                type="button"
                onClick={() => wallet.login()}
                className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover cursor-pointer"
              >
                Connect wallet
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!validAmount || !wCtx || wCtx.shareBalance === 0n}
                  onClick={() => openModal("withdraw")}
                  className="h-11 rounded-lg bg-brand-black text-xs font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                >
                  Withdraw
                </button>
                <button
                  type="button"
                  disabled={!wCtx || wCtx.shareBalance === 0n}
                  onClick={() => openModal("redeem")}
                  className="h-11 rounded-lg border border-border bg-surface text-xs font-medium text-primary hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                >
                  Withdraw All
                </button>
              </div>
            )}
          </div>
        )}

        <div aria-live="polite" className="space-y-2">
          {receiptInfo && (
            <div className="rounded-md border border-border bg-surface-muted p-3 text-xs text-primary space-y-1.5">
              <p className="font-medium">{receiptInfo.summary}</p>
              <div className="flex flex-wrap gap-3">
                {explorerTxUrl(receiptInfo.chainId, receiptInfo.hash) && (
                  <a
                    href={explorerTxUrl(receiptInfo.chainId, receiptInfo.hash)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent underline"
                  >
                    View receipt
                  </a>
                )}
                {receiptInfo.showBridgeBack && (
                  <a
                    href="https://bridge.etherlink.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline"
                  >
                    Bridge to Tezos X ↗
                  </a>
                )}
              </div>
            </div>
          )}

          {errorMessage && !modal && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
              {errorMessage}
            </p>
          )}
        </div>
      </div>

      {modalContent}
    </aside>
  );
}
