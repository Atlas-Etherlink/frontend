"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { erc20Abi, formatUnits, getAddress } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import {
  TEZOS_X_DEFAULT_DEPOSIT_TOKEN,
  TEZOS_X_DEPOSIT_TOKENS,
  type TezosXDepositToken,
} from "@/lib/chain-config/chains";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import { executeTezosXSwap, fetchTezosXSwapQuote, type TezosXSwapQuote } from "@/lib/cross-chain";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { ACKNOWLEDGEMENT_POINTS, AMOUNT_REASON_TEXT, executeDeposit, readDepositContext } from "@/lib/vault-actions";
import { parseAmountInput } from "@/lib/vault-actions/amount";
import { classifyTxError } from "@/lib/vault-actions/errors";
import { useDepositFlow } from "../../hooks/useDepositFlow";
import { useTezosWalletTokens, type TezosWalletTokenBalance } from "../../hooks/useTezosWalletTokens";
import type { VaultOpportunity } from "../../types";
import { FlowStepsList, type FlowStepItem, type StepStatus } from "./FlowStepsList";
import { TezosTokenSelector } from "./TezosTokenSelector";
import { ContextError, primaryButton, progressLabel, TxLink, WalletGate } from "./TxParts";

export type DepositFlow = ReturnType<typeof useDepositFlow>;

const exact = (amount: bigint, decimals: number, symbol: string) =>
  formatTokenAmount(amount, decimals, symbol, { compact: false });

const TEZOS_USDC_TOKEN = TEZOS_X_DEPOSIT_TOKENS.find((t) => t.symbol === "USDC")!;
const XTZ_GAS_RESERVE = 20_000_000_000_000_000n;

interface StepState {
  status: StepStatus;
  detail?: string | undefined;
  txHash?: string | undefined;
  errorMessage?: string | undefined;
}

interface SwapProps {
  selectedToken: TezosXDepositToken;
  onSelectToken: (token: TezosXDepositToken) => void;
  walletBalances: TezosWalletTokenBalance[] | undefined;
  isSwapMode: boolean;
  swapQuote: TezosXSwapQuote | undefined;
  swapQuoteLoading: boolean;
  swapQuoteError: boolean;
  swapBusy: string | null;
  onOpenSwapModal: () => void;
  showTokenSelector: boolean;
}

export function DepositForm({ vault }: { vault: VaultOpportunity }) {
  const queryClient = useQueryClient();
  const flow = useDepositFlow(vault);
  const [selectedToken, setSelectedToken] = useState<TezosXDepositToken>(TEZOS_X_DEFAULT_DEPOSIT_TOKEN);
  const [modalOpen, setModalOpen] = useState(false);
  const [swapBusy, setSwapBusy] = useState<string | null>(null);
  const [swapStep, setSwapStep] = useState<StepState>({ status: "pending" });
  const [depositStep, setDepositStep] = useState<StepState>({ status: "pending" });
  const [receivedUsdc, setReceivedUsdc] = useState<bigint | null>(null);

  const isUsdcVault = (vault.asset?.symbol ?? "").toUpperCase() === "USDC";
  const walletTokensQuery = useTezosWalletTokens(isUsdcVault ? flow.account : null);
  const isSwapMode = isUsdcVault && selectedToken.symbol !== "USDC";

  const parsedSwapAmount = isSwapMode ? parseAmountInput(flow.input, selectedToken.decimals) : null;
  const validSwapAmount = parsedSwapAmount?.ok ? parsedSwapAmount.value : null;

  const swapQuoteQuery = useQuery({
    queryKey: [
      "atlas",
      "v1-lifi-swap-quote",
      flow.account?.toLowerCase(),
      selectedToken.symbol,
      validSwapAmount?.toString() ?? "0",
    ],
    enabled: Boolean(isSwapMode && flow.account && validSwapAmount),
    staleTime: 20_000,
    retry: 0,
    queryFn: () =>
      fetchTezosXSwapQuote({
        account: flow.account!,
        fromToken: selectedToken,
        toToken: TEZOS_USDC_TOKEN,
        fromAmount: validSwapAmount!,
        publicClient: getMainnetClient(),
      }),
  });

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !swapBusy) setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, swapBusy]);

  const runSwapAndDeposit = async () => {
    if (!flow.account || !vault.asset?.address) return;
    const client = getMainnetClient();
    const vaultAddr = getAddress(vault.vault_address);
    setSwapBusy("Running…");
    let swapDoneLocal = swapStep.status === "success";

    try {
      const walletClient = await flow.getWalletClient();
      let usdcToDeposit = receivedUsdc;

      // Step 1: Swap on Tezos X (skip if already completed on retry)
      if (!swapDoneLocal) {
        if (!swapQuoteQuery.data) {
          throw new Error("Swap quote unavailable. Retry quote and try again.");
        }
        setSwapStep({ status: "loading", detail: "Preparing swap…" });
        const beforeUsdc = await client.readContract({
          address: TEZOS_USDC_TOKEN.address,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [flow.account],
        });
        const swapRes = await executeTezosXSwap({
          publicClient: client,
          walletClient,
          quote: swapQuoteQuery.data,
          onProgress: (p) => {
            const label = p.step === "approve" ? `${selectedToken.symbol} approval` : "swap";
            const detail =
              p.phase === "simulating"
                ? `Simulating ${label}…`
                : p.phase === "signing"
                  ? `Confirm ${label} in wallet…`
                  : "Waiting for receipt…";
            setSwapStep({ status: "loading", detail, txHash: p.hash });
          },
        });
        const afterUsdc = await client.readContract({
          address: TEZOS_USDC_TOKEN.address,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [flow.account],
        });
        usdcToDeposit = afterUsdc > beforeUsdc ? afterUsdc - beforeUsdc : swapRes.receivedAmountEstimate;
        setReceivedUsdc(usdcToDeposit);
        setSwapStep({
          status: "success",
          detail: `Received ${exact(usdcToDeposit, 6, "USDC")}`,
          txHash: swapRes.swapHash,
        });
        swapDoneLocal = true;
      }

      if (!usdcToDeposit || usdcToDeposit <= 0n) {
        throw new Error("Could not determine received USDC amount.");
      }

      // Step 2: Approve & Deposit exact received USDC into V1.1 vault
      setDepositStep({ status: "loading", detail: "Reading vault allowance…" });
      const ctx = await readDepositContext(client, {
        vault: vaultAddr,
        account: flow.account,
        registryAsset: vault.asset.address,
      });
      const finalAmt = usdcToDeposit <= ctx.assetBalance ? usdcToDeposit : ctx.assetBalance;
      const depRes = await executeDeposit({
        publicClient: client,
        walletClient,
        chainId: ETHERLINK_CHAIN_ID,
        vault: vaultAddr,
        asset: ctx.asset,
        amount: finalAmt,
        needsApproval: ctx.allowance < finalAmt,
        onProgress: (p) => {
          const label = p.step === "approve" ? "USDC approval" : "deposit";
          const detail =
            p.phase === "simulating"
              ? `Simulating ${label}…`
              : p.phase === "signing"
                ? `Confirm ${label} in wallet…`
                : "Waiting for receipt…";
          setDepositStep({ status: "loading", detail, txHash: p.hash });
        },
      });
      setDepositStep({
        status: "success",
        detail: `Deposited ${exact(finalAmt, ctx.assetDecimals, ctx.assetSymbol)}`,
        txHash: depRes.depositHash,
      });
      flow.setInput("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["atlas", "deposit-context"] }),
        queryClient.invalidateQueries({ queryKey: ["atlas", "withdraw-context"] }),
        queryClient.invalidateQueries({ queryKey: ["atlas", "vault-onchain"] }),
        queryClient.invalidateQueries({ queryKey: ["atlas", "tezosx-wallet-tokens"] }),
      ]);
    } catch (err) {
      const msg = classifyTxError(err).message;
      if (!swapDoneLocal) {
        setSwapStep({ status: "error", errorMessage: msg });
      } else {
        setDepositStep({ status: "error", errorMessage: msg });
      }
    } finally {
      setSwapBusy(null);
    }
  };

  const steps: FlowStepItem[] = [
    {
      id: "swap",
      title: `Swap ${selectedToken.symbol} → USDC on Tezos X`,
      status: swapStep.status,
      detail:
        swapStep.detail ??
        (swapQuoteQuery.data
          ? `≈ ${exact(swapQuoteQuery.data.toAmount, 6, "USDC")} via ${swapQuoteQuery.data.tool}`
          : "Via LI.FI router on Tezos X"),
      txHash: swapStep.txHash,
      chainId: ETHERLINK_CHAIN_ID,
      errorMessage: swapStep.errorMessage,
    },
    {
      id: "deposit",
      title: `Deposit USDC into ${vault.name ?? "vault"}`,
      status: depositStep.status,
      detail: depositStep.detail ?? "Exact approval & ERC-4626 deposit",
      txHash: depositStep.txHash,
      chainId: ETHERLINK_CHAIN_ID,
      errorMessage: depositStep.errorMessage,
    },
  ];

  const allDone = depositStep.status === "success";
  const swapModal =
    typeof document !== "undefined" && modalOpen
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
            onClick={() => {
              if (!swapBusy) setModalOpen(false);
            }}
          >
            <div
              className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-popover space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-primary">Swap &amp; Deposit</h2>
                <button
                  type="button"
                  disabled={Boolean(swapBusy)}
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-secondary hover:bg-surface-muted hover:text-primary cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface-muted/40 p-3.5">
                <FlowStepsList steps={steps} />
              </div>

              {swapQuoteQuery.data && (
                <dl className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-secondary">Swap fee (LI.FI)</dt>
                    <dd className="font-mono font-medium text-primary tabular-nums">
                      {swapQuoteQuery.data.estimatedFeeUsd
                        ? `$${swapQuoteQuery.data.estimatedFeeUsd}`
                        : swapQuoteQuery.data.estimatedGasUsd
                          ? `Gas ${swapQuoteQuery.data.estimatedGasUsd}`
                          : "< $0.01"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-secondary">Atlas fee</dt>
                    <dd className="font-mono font-semibold text-primary">0%</dd>
                  </div>
                </dl>
              )}

              {allDone ? (
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 w-full rounded-lg bg-emerald-600 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Done
                </button>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(swapBusy) || (swapStep.status !== "success" && !swapQuoteQuery.data)}
                  onClick={() => void runSwapAndDeposit()}
                  className={primaryButton}
                >
                  {swapBusy
                    ? swapBusy
                    : swapStep.status === "error" || depositStep.status === "error"
                      ? "Retry"
                      : "Start Swap & Deposit"}
                </button>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <DepositFormView
        flow={flow}
        chainId={vault.chain_id}
        swap={{
          selectedToken,
          onSelectToken: (token) => {
            setSelectedToken(token);
            setSwapStep({ status: "pending" });
            setDepositStep({ status: "pending" });
            setReceivedUsdc(null);
          },
          walletBalances: walletTokensQuery.data,
          isSwapMode,
          swapQuote: swapQuoteQuery.data,
          swapQuoteLoading: swapQuoteQuery.isLoading,
          swapQuoteError: swapQuoteQuery.isError,
          swapBusy,
          onOpenSwapModal: () => {
            setSwapStep({ status: "pending" });
            setDepositStep({ status: "pending" });
            setReceivedUsdc(null);
            setModalOpen(true);
          },
          showTokenSelector: isUsdcVault,
        }}
      />
      {swapModal}
    </>
  );
}

/** Presentational. All chain calls live in `useDepositFlow` / `DepositForm`. */
export function DepositFormView({
  flow,
  chainId,
  swap,
}: {
  flow: DepositFlow;
  chainId: number;
  swap?: SwapProps;
}) {
  const inputId = useId();
  const ackId = useId();

  const gate = <WalletGate flow={flow} action="deposit" />;
  if (!flow.ready || !flow.authenticated || !flow.account || flow.wrongNetwork) return gate;

  if (flow.context.isPending) return <p className="text-sm text-secondary">Reading your balance…</p>;
  if (flow.context.isError || !flow.context.data) {
    return <ContextError error={flow.context.error} onRetry={() => void flow.context.refetch()} />;
  }

  const ctx = flow.context.data;
  const { assetDecimals: decimals, assetSymbol: symbol } = ctx;
  const isSwapMode = swap?.isSwapMode === true;
  const running = flow.status.kind === "running" || Boolean(swap?.swapBusy);
  const max = ctx.assetBalance < ctx.maxDeposit ? ctx.assetBalance : ctx.maxDeposit;
  const selectedBalance =
    isSwapMode && swap
      ? swap.walletBalances?.find((entry) => entry.token.symbol === swap.selectedToken.symbol)?.balance
      : undefined;
  const maxTokenSpend =
    selectedBalance !== undefined && swap?.selectedToken.isNative && selectedBalance > XTZ_GAS_RESERVE
      ? selectedBalance - XTZ_GAS_RESERVE
      : selectedBalance;
  const inputProblem =
    !isSwapMode && flow.parsed && !flow.parsed.ok && flow.parsed.reason !== "empty"
      ? AMOUNT_REASON_TEXT[flow.parsed.reason]
      : null;
  const planProblem =
    !isSwapMode && flow.plan && !flow.plan.ok
      ? flow.plan.issue === "exceeds-balance"
        ? `You have ${exact(ctx.assetBalance, decimals, symbol)}.`
        : `The vault accepts at most ${exact(ctx.maxDeposit, decimals, symbol)} right now.`
      : null;
  const ready = isSwapMode
    ? Boolean(swap?.swapQuote) && flow.acknowledged && !running
    : flow.plan?.ok === true && flow.acknowledged && !running;
  const amount = flow.parsed?.ok ? flow.parsed.value : null;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor={inputId} className="text-sm font-medium text-primary">
            Amount
          </label>
          <span className="text-xs text-muted tabular-nums">
            Wallet:{" "}
            {isSwapMode && swap && selectedBalance !== undefined
              ? exact(selectedBalance, swap.selectedToken.decimals, swap.selectedToken.symbol)
              : exact(ctx.assetBalance, decimals, symbol)}
          </span>
        </div>
        <div className="mt-1.5 flex min-h-11 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <input
            id={inputId}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={flow.input}
            disabled={running}
            aria-invalid={Boolean(inputProblem || planProblem)}
            onChange={(e) => flow.setInput(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base tabular-nums text-primary outline-none"
          />
          {swap?.showTokenSelector ? (
            <TezosTokenSelector
              selected={swap.selectedToken}
              balances={swap.walletBalances}
              disabled={running}
              onSelect={swap.onSelectToken}
            />
          ) : (
            <span className="text-sm text-secondary">{symbol}</span>
          )}
          <button
            type="button"
            disabled={running || (isSwapMode ? !maxTokenSpend || maxTokenSpend === 0n : max === 0n)}
            onClick={() => {
              if (isSwapMode && swap && maxTokenSpend !== undefined) {
                flow.setInput(formatUnits(maxTokenSpend, swap.selectedToken.decimals));
              } else {
                flow.setInput(formatUnits(max, decimals));
              }
            }}
            className="rounded-md border border-border bg-surface-muted px-2 py-1 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
          >
            Max
          </button>
        </div>
        {(inputProblem || planProblem) && <p className="mt-1.5 text-xs text-red-700">{inputProblem ?? planProblem}</p>}
      </div>

      {isSwapMode && swap && (
        <p className="text-xs text-secondary tabular-nums">
          {swap.swapQuoteLoading
            ? `Quoting ${swap.selectedToken.symbol} → ${symbol} via LI.FI…`
            : swap.swapQuoteError
              ? `No LI.FI swap route for ${swap.selectedToken.symbol} → ${symbol} right now.`
              : swap.swapQuote
                ? `≈ ${exact(swap.swapQuote.toAmount, decimals, symbol)} via ${swap.swapQuote.tool}`
                : `Enter a ${swap.selectedToken.symbol} amount to quote via LI.FI.`}
        </p>
      )}

      {!isSwapMode && flow.plan?.ok && (
        <dl className="space-y-1 text-xs text-secondary">
          <div className="flex justify-between">
            <dt>You receive (estimate)</dt>
            <dd className="text-primary tabular-nums">
              {flow.preview.data !== undefined
                ? `${formatTokenAmount(flow.preview.data, ctx.shareDecimals, null, { compact: false })} shares`
                : "…"}
            </dd>
          </div>
          {flow.plan.needsApproval && amount !== null && (
            <p>Two transactions: approve exactly {exact(amount, decimals, symbol)}, then deposit.</p>
          )}
        </dl>
      )}

      {!flow.acknowledged && (
        <div className="rounded-md border border-border-subtle bg-surface-muted/60 p-3 text-xs text-secondary">
          <p className="font-semibold text-primary">Before your first deposit</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            {ACKNOWLEDGEMENT_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <label htmlFor={ackId} className="mt-2.5 flex items-start gap-2 font-medium text-primary cursor-pointer">
            <input id={ackId} type="checkbox" onChange={(e) => e.target.checked && flow.acknowledge()} className="mt-0.5" />
            I understand these risks.
          </label>
        </div>
      )}

      <button
        type="button"
        disabled={!ready}
        onClick={() => (isSwapMode && swap ? swap.onOpenSwapModal() : void flow.submit())}
        className={primaryButton}
      >
        {swap?.swapBusy
          ? swap.swapBusy
          : flow.status.kind === "running"
            ? progressLabel(flow.status.progress)
            : isSwapMode && swap
              ? `Swap ${swap.selectedToken.symbol} & Deposit`
              : flow.plan?.ok && flow.plan.needsApproval
                ? "Approve and deposit"
                : "Deposit"}
      </button>

      <div aria-live="polite" className="text-sm">
        {!isSwapMode && flow.status.kind === "running" && flow.status.progress.hash && (
          <p className="text-secondary">
            Waiting for confirmation. <TxLink chainId={chainId} hash={flow.status.progress.hash} />
          </p>
        )}
        {!isSwapMode && flow.status.kind === "success" && (
          <p className="text-emerald-800">
            Deposit confirmed: {exact(flow.status.amount, decimals, symbol)}.{" "}
            <TxLink chainId={chainId} hash={flow.status.hash} />
          </p>
        )}
        {!isSwapMode && flow.status.kind === "error" && (
          <p role="alert" className="text-red-700">
            {flow.status.error.message}{" "}
            {flow.status.error.hash && <TxLink chainId={chainId} hash={flow.status.error.hash} />}
          </p>
        )}
      </div>

      {ctx.shareBalance > 0n && (
        <p className="border-t border-border-subtle pt-3 text-xs text-secondary">
          Your position: {exact(ctx.positionAssets, decimals, symbol)}
        </p>
      )}
    </div>
  );
}
