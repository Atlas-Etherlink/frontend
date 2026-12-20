"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useId, useState } from "react";
import { erc20Abi, formatUnits, getAddress, type Address } from "viem";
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
import { formatApy } from "@/lib/utils/formatters";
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

  // Direct target-chain deposit context (includes V2 gate verification)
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
          if (p.phase === "pending") setBusyMessage("Waiting for Tezos X receipt…");
        },
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: ETHERLINK_CHAIN_ID,
        hash: res.originTxHash,
        summary: `Submitted via ${res.provider.toUpperCase()}. Vault V2 shares on ${targetChainLabel} mint directly to ${account.slice(0, 6)}…${account.slice(-4)}.`,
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
      setErrorMessage("This Vault V2 has an on-chain KYC/permission enter-gate and cannot accept public deposits.");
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
        setBusyMessage(`Switching wallet to ${targetChainLabel}…`);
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
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label} on ${targetChainLabel}…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in your wallet…`);
          if (p.phase === "pending") setBusyMessage("Waiting for on-chain confirmation…");
        },
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.depositHash,
        summary: `Deposited into Vault V2 on ${targetChainLabel}.`,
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
        setBusyMessage(`Switching wallet to ${targetChainLabel}…`);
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
          if (p.phase === "simulating") setBusyMessage(`Simulating ${label} on ${targetChainLabel}…`);
          if (p.phase === "signing") setBusyMessage(`Confirm ${label} in your wallet…`);
          if (p.phase === "pending") setBusyMessage("Waiting for on-chain confirmation…");
        },
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.hash,
        summary: plan.full
          ? `Redeemed all Vault V2 shares on ${targetChainLabel}.`
          : `Withdrew ${destSymbol} on ${targetChainLabel}.`,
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
  const activeDepositBalance =
    routeMode === "cross_chain_intent" ? originBalanceQuery.data : directDepositCtxQuery.data?.assetBalance;
  const activeDepositDecimals =
    routeMode === "cross_chain_intent" ? tezosUsdc.decimals : (directDepositCtxQuery.data?.assetDecimals ?? destDecimals);

  return (
    <aside aria-label="Cross-chain deposit and withdraw" className="space-y-4 lg:sticky lg:top-20">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <p className="text-sm font-semibold">Automated Screen · Unreviewed External Pool</p>
        <p className="mt-1 text-xs leading-relaxed opacity-90">
          This Morpho Vault V2 runs on {targetChainLabel}. It passed Atlas&apos;s automated liquidity, fee, and warning
          gates, not a manual security review.
        </p>
        <a href="#risk" className="mt-2 inline-block text-xs font-semibold underline underline-offset-2">
          Read policy &amp; risks
        </a>
      </div>

      {/* Always-visible 4-Layer Cross-Chain & Vault Fee Transparency Box */}
      <section
        aria-label="Cross-chain and vault fee breakdown"
        className="rounded-lg border border-border bg-surface p-4 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-border-subtle pb-2">
          <h2 className="text-sm font-semibold text-primary">Cross-Chain &amp; Vault Fees</h2>
          <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-secondary">
            0% Atlas fee
          </span>
        </div>

        <dl className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <dt className="text-secondary">1. Tezos X origin gas (42793)</dt>
            <dd className="text-right font-mono font-medium text-primary tabular-nums">&lt; 0.01 XTZ (&lt; $0.01)</dd>
          </div>

          <div className="flex items-start justify-between gap-2">
            <dt className="text-secondary">
              2. Bridge / solver fee ({routeMode === "cross_chain_intent" ? "1-click intent" : "direct / official bridge"})
            </dt>
            <dd className="text-right font-mono font-medium text-primary tabular-nums">
              {routeMode === "cross_chain_intent" ? (
                quoteQuery.data ? (
                  <>
                    {quoteQuery.data.estimatedFeeUsd ? `$${quoteQuery.data.estimatedFeeUsd}` : ""}
                    {solverSpreadRaw !== null
                      ? ` (${formatTokenAmount(solverSpreadRaw, 6, "USDC", { compact: false })}${
                          solverSpreadPct !== null ? ` · ${solverSpreadPct.toFixed(2)}%` : ""
                        })`
                      : quoteQuery.data.estimatedFeeUsd
                        ? ""
                        : "Included in quote"}
                  </>
                ) : (
                  "Quoted before sign"
                )
              ) : (
                "$0 direct (LZ fee if bridging)"
              )}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-2">
            <dt className="text-secondary">3. {targetChainLabel} exit / claim gas</dt>
            <dd className="text-right font-mono font-medium text-primary tabular-nums">
              {vault.chain_id === 8453 ? "~$0.01 – $0.03 ETH" : "~$1.50 – $6.00 ETH"}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-2 border-t border-border-subtle pt-2">
            <dt className="text-secondary">4. Vault V2 performance / mgmt fee</dt>
            <dd className="text-right font-mono font-medium text-primary tabular-nums">
              {perfFee !== null ? `${(perfFee * 100).toFixed(1)}%` : "—"} /{" "}
              {mgmtFee !== null ? `${(mgmtFee * 100).toFixed(2)}% yr` : "—"}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-2">
            <dt className="font-medium text-primary">Net APY (after vault fees)</dt>
            <dd className="text-right font-mono font-semibold text-primary tabular-nums">{formatApy(netApy)}</dd>
          </div>

          {estAnnualNetTokens !== null && estAnnualNetTokens > 0 && (
            <div className="flex items-start justify-between gap-2 rounded-md bg-surface-muted px-2.5 py-1.5">
              <dt className="text-secondary">Est. net yield (1 yr / 1 mo)</dt>
              <dd className="text-right font-mono font-medium text-primary tabular-nums">
                +{estAnnualNetTokens.toFixed(2)} / +{(estAnnualNetTokens / 12).toFixed(2)} {destSymbol}
              </dd>
            </div>
          )}
        </dl>

        {isEthereumSmallDeposit && (
          <p role="note" className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-950">
            <strong>Gas-drag notice:</strong> Ethereum Mainnet withdrawal gas (~$1.50–$6.00) can offset several weeks of
            yield on deposits under 500 {destSymbol}. Consider a Base (8453) Vault V2 for ~$0.01 exit gas.
          </p>
        )}
      </section>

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
              className={`-mb-px flex-1 border-b-2 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer ${
                tab === t ? "border-primary text-primary" : "border-transparent text-secondary hover:text-primary"
              }`}
            >
              {t === "deposit" ? "Deposit" : "Withdraw"}
            </button>
          ))}
        </div>

        {/* Amount preview & route controls remain accessible; Connect Wallet CTA gates signing */}
        {tab === "deposit" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-secondary">Execution route</span>
              <div role="group" aria-label="Deposit route" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!isUsdcAsset}
                  aria-pressed={routeMode === "cross_chain_intent"}
                  onClick={() => setRouteMode("cross_chain_intent")}
                  className={`h-10 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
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
                  className={`h-10 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    routeMode === "direct_target_chain"
                      ? "border-accent bg-accent-light text-accent"
                      : "border-border bg-surface text-secondary hover:bg-surface-muted"
                  }`}
                >
                  Direct on {targetChainLabel}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <label htmlFor={`${tabsId}-amount`} className="font-medium text-primary">
                  Deposit amount ({destSymbol})
                </label>
                {activeDepositBalance !== undefined && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span>
                      {routeMode === "cross_chain_intent" ? "Tezos X:" : "Balance:"}{" "}
                      {formatTokenAmount(
                        activeDepositBalance,
                        activeDepositDecimals,
                        routeMode === "cross_chain_intent" ? "USDC" : destSymbol,
                        { compact: false },
                      )}
                    </span>
                    {activeDepositBalance > 0n && (
                      <button
                        type="button"
                        onClick={() => setAmountInput(formatUnits(activeDepositBalance, activeDepositDecimals))}
                        className="rounded-md border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface-hover cursor-pointer"
                      >
                        Max
                      </button>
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
                placeholder={`100.00`}
                className="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-primary tabular-nums outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            {!wallet.authenticated || !account ? (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-secondary">
                  Enter any amount above to preview net yield and fee drag, then connect your non-custodial 0x wallet to
                  execute.
                </p>
                <button
                  type="button"
                  onClick={() => wallet.login()}
                  className="h-11 w-full rounded-md bg-brand-black text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover cursor-pointer"
                >
                  Connect wallet
                </button>
              </div>
            ) : (
              <>
                {directDepositCtxQuery.data?.isDepositGated && (
                  <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                    This Vault V2 enforces an on-chain permission/KYC gate (`receiveSharesGate`). Public deposits are
                    blocked to protect you from a revert.
                  </p>
                )}

                {routeMode === "cross_chain_intent" && validAmount !== null && (
                  <div className="rounded-md border border-border-subtle bg-surface-muted p-3 text-xs space-y-1.5">
                    {quoteQuery.isLoading ? (
                      <p className="text-secondary">Fetching Relay / LI.FI cross-chain solver quote…</p>
                    ) : quoteQuery.isError ? (
                      <div className="space-y-2 text-amber-950">
                        <p className="font-medium">
                          1-click solver liquidity from Tezos X (42793) to {targetChainLabel} is currently unavailable.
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
                          </a>{" "}
                          (LayerZero XTZ message fee only), then deposit directly on {targetChainLabel}:
                        </p>
                        <button
                          type="button"
                          onClick={() => setRouteMode("direct_target_chain")}
                          className="h-9 w-full rounded-md border border-border bg-surface text-xs font-medium text-primary hover:bg-surface-hover cursor-pointer"
                        >
                          Use Direct Deposit on {targetChainLabel}
                        </button>
                      </div>
                    ) : quoteQuery.data ? (
                      <>
                        <div className="flex justify-between">
                          <span className="text-secondary">Solver provider</span>
                          <span className="font-semibold uppercase text-primary">{quoteQuery.data.provider}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-secondary">Total debit on Tezos X</span>
                          <span className="font-mono font-medium text-primary tabular-nums">
                            {formatTokenAmount(quoteQuery.data.originAmountIn, 6, "USDC", { compact: false })}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-secondary">Net deposited into Vault V2</span>
                          <span className="font-mono font-medium text-primary tabular-nums">
                            {formatTokenAmount(quoteQuery.data.destinationDepositAmount, destDecimals, destSymbol, {
                              compact: false,
                            })}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-secondary">Cross-chain solver fee</span>
                          <span className="font-mono font-medium text-primary tabular-nums">
                            {quoteQuery.data.estimatedFeeUsd ? `$${quoteQuery.data.estimatedFeeUsd}` : ""}
                            {solverSpreadRaw !== null
                              ? ` (${formatTokenAmount(solverSpreadRaw, 6, "USDC", { compact: false })})`
                              : ""}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-secondary">Shares recipient ({targetChainLabel})</span>
                          <span className="font-mono text-primary">
                            {account.slice(0, 6)}…{account.slice(-4)}
                          </span>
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
                        className="mt-0.5 h-4 w-4"
                      />
                      <span>I understand the cross-chain fees and unreviewed external pool risks.</span>
                    </label>
                  </div>
                )}

                {routeMode === "cross_chain_intent" ? (
                  <button
                    type="button"
                    disabled={Boolean(busyMessage) || !quoteQuery.data || (!alreadyAcked && !ackChecked)}
                    onClick={() => void handleCrossChainDeposit()}
                    className="h-11 w-full rounded-md bg-brand-black text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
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
                    disabled={
                      Boolean(busyMessage) ||
                      !validAmount ||
                      Boolean(directDepositCtxQuery.data?.isDepositGated) ||
                      (!alreadyAcked && !ackChecked)
                    }
                    onClick={() => void handleDirectTargetDeposit()}
                    className="h-11 w-full rounded-md bg-brand-black text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                  >
                    {busyMessage
                      ? busyMessage
                      : wallet.wrongNetwork
                        ? `Switch to ${targetChainLabel} & Deposit`
                        : `Deposit on ${targetChainLabel}`}
                  </button>
                )}
              </>
            )}
          </div>
        ) : !wallet.authenticated || !account ? (
          <div className="space-y-3 pt-1">
            <p className="text-sm text-secondary">
              Connect your 0x wallet to check Vault V2 shares and withdraw directly on {targetChainLabel}.
            </p>
            <button
              type="button"
              onClick={() => wallet.login()}
              className="h-11 w-full rounded-md bg-brand-black text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover cursor-pointer"
            >
              Connect wallet
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-md border border-border-subtle bg-surface-muted p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-secondary">Your position ({targetChainLabel})</span>
                <span className="font-mono font-medium text-primary tabular-nums">
                  {wCtx
                    ? formatTokenAmount(wCtx.positionAssets, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false })
                    : "Loading…"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Withdrawable now</span>
                <span className="font-mono text-primary tabular-nums">
                  {wCtx ? formatTokenAmount(maxExitNow, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false }) : "Loading…"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`${tabsId}-withdraw`} className="font-medium text-primary">
                  Partial withdraw amount ({destSymbol})
                </label>
                {wCtx && maxExitNow > 0n && (
                  <button
                    type="button"
                    onClick={() => setAmountInput(formatUnits(maxExitNow, wCtx.assetDecimals))}
                    className="rounded-md border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface-hover cursor-pointer"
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
                placeholder={`0.00`}
                className="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-primary tabular-nums outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={Boolean(busyMessage) || !validAmount || !wCtx || wCtx.shareBalance === 0n}
                onClick={() => void handleTargetWithdraw(false)}
                className="h-11 rounded-md bg-brand-black text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
              >
                {wallet.wrongNetwork ? "Switch & Withdraw" : "Withdraw Amount"}
              </button>
              <button
                type="button"
                disabled={Boolean(busyMessage) || !wCtx || wCtx.shareBalance === 0n}
                onClick={() => void handleTargetWithdraw(true)}
                className="h-11 rounded-md border border-border bg-surface text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
              >
                Full Exit (Redeem All)
              </button>
            </div>
          </div>
        )}

        <div aria-live="polite" className="space-y-2">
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
        </div>

        <p className="text-xs text-muted">
          Withdrawals and Merkl claims execute directly on {targetChainLabel}. Yield is variable and not guaranteed.
        </p>
      </div>
    </aside>
  );
}
