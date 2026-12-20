"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useId, useState } from "react";
import { erc20Abi, getAddress, type Address } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { CANONICAL_USDC_BY_CHAIN, chainDisplayName } from "@/lib/chain-config/chains";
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
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { parseAmountInput } from "@/lib/vault-actions/amount";
import { classifyTxError } from "@/lib/vault-actions/errors";
import { withdrawableNow } from "@/lib/vault-actions/withdraw";
import { useTxWallet } from "../../hooks/useTxWallet";
import type { VaultOpportunity } from "../../types";

type Tab = "deposit" | "withdraw";
type DepositRouteMode = "cross_chain_intent" | "direct_target_chain";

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
  const [routeMode, setRouteMode] = useState<DepositRouteMode>(
    isUsdcAsset ? "cross_chain_intent" : "direct_target_chain",
  );
  const [amountInput, setAmountInput] = useState("");
  const [ackChecked, setAckChecked] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receiptInfo, setReceiptInfo] = useState<{ chainId: number; hash: string; summary: string } | null>(null);
  const tabsId = useId();

  // Active signing chain depends on whether we sign a 1-click solver intent on Tezos X (42793) or directly on the pool's chain.
  const activeChainId = tab === "deposit" && routeMode === "cross_chain_intent" ? ETHERLINK_CHAIN_ID : vault.chain_id;
  const wallet = useTxWallet(activeChainId);
  const account = wallet.account;
  const alreadyAcked = account ? hasAcknowledgedCrossChain(account) : false;

  const destDecimals = vault.asset?.decimals ?? 6;
  const destSymbol = vault.asset?.symbol ?? "Asset";
  const destAssetAddr = (v2Detail?.assetAddress ?? (vault.asset?.address ? getAddress(vault.asset.address) : null)) as Address | null;
  const destVaultAddr = getAddress(vault.vault_address);

  const parsedAmount = parseAmountInput(amountInput, destDecimals);
  const validAmount = parsedAmount.ok ? parsedAmount.value : null;

  // Read Tezos X USDC balance when in cross-chain solver mode
  const tezosUsdc = CANONICAL_USDC_BY_CHAIN[ETHERLINK_CHAIN_ID]!;
  const originBalanceQuery = useQuery({
    queryKey: ["atlas", "tezosx-usdc-balance", account?.toLowerCase()],
    enabled: Boolean(account) && tab === "deposit" && routeMode === "cross_chain_intent",
    staleTime: 15_000,
    queryFn: () =>
      getMainnetClient().readContract({
        address: tezosUsdc.address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [account!],
      }),
  });

  // Live Relay / LI.FI solver quote
  const quoteQuery = useQuery({
    queryKey: [
      "atlas",
      "cross-chain-quote",
      account?.toLowerCase(),
      vault.chain_id,
      destVaultAddr,
      destAssetAddr,
      validAmount?.toString() ?? "0",
    ],
    enabled:
      Boolean(account) &&
      Boolean(destAssetAddr) &&
      tab === "deposit" &&
      routeMode === "cross_chain_intent" &&
      validAmount !== null,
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
      }),
  });

  // Direct target-chain deposit context
  const directDepositCtxQuery = useQuery({
    queryKey: ["atlas", "v2-deposit-ctx", vault.chain_id, destVaultAddr, account?.toLowerCase()],
    enabled: Boolean(account) && tab === "deposit" && routeMode === "direct_target_chain",
    staleTime: 15_000,
    queryFn: () => morphoV2Adapter.readDepositContext(vault.chain_id, destVaultAddr, account!, vault.asset?.address ?? null),
  });

  // Target-chain withdraw context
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

  const requireAckOrRecord = (): boolean => {
    if (!account) return false;
    if (alreadyAcked) return true;
    if (!ackChecked) {
      setErrorMessage("Please review and confirm the cross-chain unreviewed pool disclosure before signing.");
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
        setBusyMessage("Switching wallet to Tezos X Mainnet (42793)…");
        await wallet.switchNetwork(ETHERLINK_CHAIN_ID);
      }
      const walletClient = await wallet.getWalletClient(ETHERLINK_CHAIN_ID);
      const res = await executeCrossChainIntentDeposit({
        originPublicClient: getMainnetClient(),
        destinationPublicClient: getPublicClientForChain(vault.chain_id),
        walletClient,
        quote: quoteQuery.data,
        onProgress: (p) => {
          const label = p.step === "approve" ? "exact USDC approval" : `${quoteQuery.data.provider.toUpperCase()} cross-chain deposit`;
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label} on Tezos X…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in your wallet…`);
          if (p.phase === "pending") setBusyMessage(`Waiting for Tezos X receipt…`);
        },
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: ETHERLINK_CHAIN_ID,
        hash: res.originTxHash,
        summary: `Submitted via ${res.provider.toUpperCase()}. Vault V2 shares on ${chainDisplayName(vault.chain_id)} mint directly to ${account.slice(0, 6)}…${account.slice(-4)}.`,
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
    if (!requireAckOrRecord()) return;
    setErrorMessage(null);
    setReceiptInfo(null);
    const ctx = directDepositCtxQuery.data;
    if (validAmount > ctx.assetBalance) {
      setErrorMessage(`Insufficient ${ctx.assetSymbol} balance on ${chainDisplayName(vault.chain_id)}.`);
      return;
    }
    try {
      if (wallet.wrongNetwork) {
        setBusyMessage(`Switching wallet to ${chainDisplayName(vault.chain_id)}…`);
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
          const label = p.step === "approve" ? `exact ${ctx.assetSymbol} approval` : "Vault V2 deposit";
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label} on ${chainDisplayName(vault.chain_id)}…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in your wallet…`);
          if (p.phase === "pending") setBusyMessage("Waiting for on-chain confirmation…");
        },
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.depositHash,
        summary: `Deposited into Vault V2 on ${chainDisplayName(vault.chain_id)}.`,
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
      const msg =
        plan.issue === "no-position"
          ? "No active shares held in this vault."
          : plan.issue === "exceeds-liquidity"
            ? "Amount exceeds current Vault V2 withdrawable liquidity."
            : "Amount exceeds your current position.";
      setErrorMessage(msg);
      return;
    }

    try {
      if (wallet.wrongNetwork) {
        setBusyMessage(`Switching wallet to ${chainDisplayName(vault.chain_id)}…`);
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
          const label = plan.full ? "full share redemption" : "partial withdrawal";
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label} on ${chainDisplayName(vault.chain_id)}…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in your wallet…`);
          if (p.phase === "pending") setBusyMessage("Waiting for on-chain confirmation…");
        },
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.hash,
        summary: plan.full
          ? `Redeemed all Vault V2 shares on ${chainDisplayName(vault.chain_id)}.`
          : `Withdrew ${destSymbol} on ${chainDisplayName(vault.chain_id)}.`,
      });
      await queryClient.invalidateQueries({ queryKey: ["atlas"] });
    } catch (err) {
      setErrorMessage(classifyTxError(err).message);
    } finally {
      setBusyMessage(null);
    }
  };

  const wCtx = withdrawCtxQuery.data;
  const maxExitNow = wCtx ? withdrawableNow(wCtx) : 0n;

  return (
    <aside aria-label="Cross-chain deposit and withdraw" className="space-y-4 lg:sticky lg:top-20">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <p className="text-sm font-semibold">Automated Screen · Unreviewed External Pool</p>
        <p className="mt-1 text-xs leading-relaxed opacity-90">
          This Morpho Vault V2 runs on {chainDisplayName(vault.chain_id)}. It passed Atlas&apos;s automated liquidity, fee,
          and warning gates, not a manual security review.
        </p>
        <a href="#risk" className="mt-2 inline-block text-xs font-semibold underline underline-offset-2">
          Read policy & risks
        </a>
      </div>

      <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
        <div role="tablist" aria-label="Vault action" className="flex border-b border-border">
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
              className={`-mb-px flex-1 border-b-2 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer ${
                tab === t ? "border-primary text-primary" : "border-transparent text-secondary hover:text-primary"
              }`}
            >
              {t === "deposit" ? "Deposit" : "Withdraw"}
            </button>
          ))}
        </div>

        {!wallet.authenticated || !account ? (
          <div className="space-y-3 pt-1">
            <p className="text-sm text-secondary">
              Connect your non-custodial 0x wallet to deposit from Tezos X or manage positions on {chainDisplayName(vault.chain_id)}.
            </p>
            <button
              type="button"
              onClick={() => wallet.login()}
              className="w-full rounded-md bg-brand-black py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover cursor-pointer"
            >
              Connect wallet
            </button>
          </div>
        ) : tab === "deposit" ? (
          <div className="space-y-3">
            {/* Execution route selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-secondary">Execution route</span>
              <div role="group" aria-label="Deposit route" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!isUsdcAsset}
                  aria-pressed={routeMode === "cross_chain_intent"}
                  onClick={() => setRouteMode("cross_chain_intent")}
                  className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    routeMode === "cross_chain_intent"
                      ? "border-accent bg-accent-light text-accent"
                      : "border-border bg-surface text-secondary hover:bg-surface-muted"
                  }`}
                >
                  Tezos X 1-Click
                </button>
                <button
                  type="button"
                  aria-pressed={routeMode === "direct_target_chain"}
                  onClick={() => setRouteMode("direct_target_chain")}
                  className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    routeMode === "direct_target_chain"
                      ? "border-accent bg-accent-light text-accent"
                      : "border-border bg-surface text-secondary hover:bg-surface-muted"
                  }`}
                >
                  Direct on {chainDisplayName(vault.chain_id)}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <label htmlFor={`${tabsId}-amount`}>Deposit amount ({destSymbol})</label>
                {routeMode === "cross_chain_intent" && originBalanceQuery.data !== undefined && (
                  <span className="tabular-nums">
                    Tezos X: {formatTokenAmount(originBalanceQuery.data, tezosUsdc.decimals, "USDC", { compact: false })}
                  </span>
                )}
                {routeMode === "direct_target_chain" && directDepositCtxQuery.data && (
                  <span className="tabular-nums">
                    Balance:{" "}
                    {formatTokenAmount(
                      directDepositCtxQuery.data.assetBalance,
                      directDepositCtxQuery.data.assetDecimals,
                      directDepositCtxQuery.data.assetSymbol,
                      { compact: false },
                    )}
                  </span>
                )}
              </div>
              <input
                id={`${tabsId}-amount`}
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={`0.00 ${destSymbol}`}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-primary tabular-nums outline-none focus:border-accent"
              />
            </div>

            {routeMode === "cross_chain_intent" && validAmount !== null && (
              <div className="rounded-md border border-border-subtle bg-surface-muted p-3 text-xs space-y-1.5">
                {quoteQuery.isLoading ? (
                  <p className="text-secondary">Fetching Relay / LI.FI cross-chain solver quote…</p>
                ) : quoteQuery.isError ? (
                  <div className="space-y-2 text-amber-950">
                    <p className="font-medium">
                      1-click solver liquidity from Tezos X (42793) to {chainDisplayName(vault.chain_id)} is currently unavailable.
                    </p>
                    <p className="text-secondary">
                      Bridge {destSymbol} to your wallet via the{" "}
                      <a
                        href="https://bridge.etherlink.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-primary underline"
                      >
                        official Etherlink Bridge ↗
                      </a>
                      , then deposit directly on {chainDisplayName(vault.chain_id)}:
                    </p>
                    <button
                      type="button"
                      onClick={() => setRouteMode("direct_target_chain")}
                      className="w-full rounded-md border border-border bg-surface py-1.5 text-xs font-medium text-primary hover:bg-surface-hover cursor-pointer"
                    >
                      Use Direct Deposit on {chainDisplayName(vault.chain_id)}
                    </button>
                  </div>
                ) : quoteQuery.data ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-secondary">Solver</span>
                      <span className="font-semibold uppercase text-primary">{quoteQuery.data.provider}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary">Pay on Tezos X (42793)</span>
                      <span className="font-mono font-medium text-primary">
                        {formatTokenAmount(quoteQuery.data.originAmountIn, 6, "USDC", { compact: false })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary">Vault deposit ({chainDisplayName(vault.chain_id)})</span>
                      <span className="font-mono font-medium text-primary">
                        {formatTokenAmount(quoteQuery.data.destinationDepositAmount, destDecimals, destSymbol, { compact: false })}
                      </span>
                    </div>
                    {quoteQuery.data.estimatedFeeUsd && (
                      <div className="flex justify-between">
                        <span className="text-secondary">Est. solver fee</span>
                        <span className="font-mono text-primary">${quoteQuery.data.estimatedFeeUsd}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-secondary">Shares recipient</span>
                      <span className="font-mono text-primary">{account.slice(0, 6)}…{account.slice(-4)}</span>
                    </div>
                  </>
                ) : null}
              </div>
            )}

            {!alreadyAcked && (
              <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 space-y-2">
                <ul className="list-disc pl-4 space-y-1">
                  {CROSS_CHAIN_UNREVIEWED_POINTS.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                <label className="flex items-start gap-2 pt-1 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackChecked}
                    onChange={(e) => setAckChecked(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>I understand this external pool is unreviewed and cross-chain execution is non-custodial.</span>
                </label>
              </div>
            )}

            {routeMode === "cross_chain_intent" ? (
              <button
                type="button"
                disabled={Boolean(busyMessage) || !quoteQuery.data || (!alreadyAcked && !ackChecked)}
                onClick={() => void handleCrossChainDeposit()}
                className="w-full rounded-md bg-brand-black py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
              >
                {busyMessage
                  ? busyMessage
                  : wallet.wrongNetwork
                    ? "Switch to Tezos X & Deposit Cross-Chain"
                    : "Sign 1-Click Cross-Chain Deposit"}
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(busyMessage) || !validAmount || (!alreadyAcked && !ackChecked)}
                onClick={() => void handleDirectTargetDeposit()}
                className="w-full rounded-md bg-brand-black py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
              >
                {busyMessage
                  ? busyMessage
                  : wallet.wrongNetwork
                    ? `Switch to ${chainDisplayName(vault.chain_id)} & Deposit`
                    : `Deposit on ${chainDisplayName(vault.chain_id)}`}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-md border border-border-subtle bg-surface-muted p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-secondary">Your position ({chainDisplayName(vault.chain_id)})</span>
                <span className="font-mono font-medium text-primary">
                  {wCtx
                    ? formatTokenAmount(wCtx.positionAssets, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false })
                    : "Loading…"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Withdrawable now</span>
                <span className="font-mono text-primary">
                  {wCtx ? formatTokenAmount(maxExitNow, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false }) : "Loading…"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${tabsId}-withdraw`} className="block text-xs text-secondary">
                Partial withdraw amount ({destSymbol})
              </label>
              <input
                id={`${tabsId}-withdraw`}
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={`0.00 ${destSymbol}`}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-primary tabular-nums outline-none focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={Boolean(busyMessage) || !validAmount || !wCtx || wCtx.shareBalance === 0n}
                onClick={() => void handleTargetWithdraw(false)}
                className="rounded-md bg-brand-black py-2.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
              >
                {wallet.wrongNetwork ? `Switch & Withdraw` : "Withdraw Amount"}
              </button>
              <button
                type="button"
                disabled={Boolean(busyMessage) || !wCtx || wCtx.shareBalance === 0n}
                onClick={() => void handleTargetWithdraw(true)}
                className="rounded-md border border-border bg-surface py-2.5 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
              >
                Full Exit (Redeem All)
              </button>
            </div>
          </div>
        )}

        {receiptInfo && (
          <div className="rounded-md border border-border bg-surface-muted p-3 text-xs text-primary space-y-1">
            <p className="font-medium">{receiptInfo.summary}</p>
            {explorerTxUrl(receiptInfo.chainId, receiptInfo.hash) && (
              <a
                href={explorerTxUrl(receiptInfo.chainId, receiptInfo.hash)!}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline"
              >
                View confirmed receipt on explorer
              </a>
            )}
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            {errorMessage}
          </p>
        )}

        <p className="text-xs text-muted">
          Withdrawals and Merkl claims execute directly on {chainDisplayName(vault.chain_id)}. Yield is variable and not guaranteed.
        </p>
      </div>
    </aside>
  );
}
