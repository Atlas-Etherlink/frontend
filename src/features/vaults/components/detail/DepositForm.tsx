"use client";

import { useQuery } from "@tanstack/react-query";
import React, { useId, useState } from "react";
import { formatUnits, getAddress } from "viem";
import { TEZOS_X_DEFAULT_DEPOSIT_TOKEN, type TezosXDepositToken } from "@/lib/chain-config/chains";
import { getMainnetClient } from "@/lib/chain-config/public-client";
import {
  executeCrossChainIntentDeposit,
  fetchCrossChainIntentQuote,
  type CrossChainIntentQuote,
} from "@/lib/cross-chain";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { ACKNOWLEDGEMENT_POINTS, AMOUNT_REASON_TEXT } from "@/lib/vault-actions";
import { parseAmountInput } from "@/lib/vault-actions/amount";
import { classifyTxError } from "@/lib/vault-actions/errors";
import { useDepositFlow } from "../../hooks/useDepositFlow";
import { useTezosWalletTokens, type TezosWalletTokenBalance } from "../../hooks/useTezosWalletTokens";
import type { VaultOpportunity } from "../../types";
import { TezosTokenSelector } from "./TezosTokenSelector";
import { ContextError, primaryButton, progressLabel, TxLink, WalletGate } from "./TxParts";

export type DepositFlow = ReturnType<typeof useDepositFlow>;

const exact = (amount: bigint, decimals: number, symbol: string) =>
  formatTokenAmount(amount, decimals, symbol, { compact: false });

interface SwapProps {
  selectedToken: TezosXDepositToken;
  onSelectToken: (token: TezosXDepositToken) => void;
  walletBalances: TezosWalletTokenBalance[] | undefined;
  isSwapMode: boolean;
  swapQuote: CrossChainIntentQuote | undefined;
  swapQuoteLoading: boolean;
  swapQuoteError: boolean;
  swapBusy: string | null;
  swapError: string | null;
  swapHash: string | null;
  onSwapSubmit: () => void;
  showTokenSelector: boolean;
}

export function DepositForm({ vault }: { vault: VaultOpportunity }) {
  const flow = useDepositFlow(vault);
  const [selectedToken, setSelectedToken] = useState<TezosXDepositToken>(TEZOS_X_DEFAULT_DEPOSIT_TOKEN);
  const [swapBusy, setSwapBusy] = useState<string | null>(null);
  const [swapError, setSwapError] = useState<string | null>(null);
  const [swapHash, setSwapHash] = useState<string | null>(null);

  const isUsdcVault = (vault.asset?.symbol ?? "").toUpperCase() === "USDC";
  const walletTokensQuery = useTezosWalletTokens(isUsdcVault ? flow.account : null);
  const isSwapMode = isUsdcVault && selectedToken.symbol !== "USDC";

  const destDecimals = flow.context.data?.assetDecimals ?? vault.asset?.decimals ?? 6;
  const parsedSwapAmount = isSwapMode ? parseAmountInput(flow.input, destDecimals) : null;
  const validSwapAmount = parsedSwapAmount?.ok ? parsedSwapAmount.value : null;

  const swapQuoteQuery = useQuery({
    queryKey: [
      "atlas",
      "v1-lifi-swap-quote",
      vault.chain_id,
      vault.vault_address.toLowerCase(),
      flow.account?.toLowerCase(),
      selectedToken.symbol,
      validSwapAmount?.toString() ?? "0",
    ],
    enabled: Boolean(isSwapMode && flow.account && vault.asset?.address && validSwapAmount),
    staleTime: 20_000,
    retry: 0,
    queryFn: () =>
      fetchCrossChainIntentQuote({
        account: flow.account!,
        destinationChainId: vault.chain_id,
        destinationVault: getAddress(vault.vault_address),
        destinationAsset: getAddress(vault.asset!.address!),
        destinationDepositAmount: validSwapAmount!,
        originPublicClient: getMainnetClient(),
        originToken: selectedToken,
      }),
  });

  const handleSwapSubmit = async () => {
    if (!swapQuoteQuery.data || !flow.account) return;
    setSwapError(null);
    setSwapHash(null);
    try {
      const walletClient = await flow.getWalletClient();
      const res = await executeCrossChainIntentDeposit({
        originPublicClient: getMainnetClient(),
        destinationPublicClient: getMainnetClient(),
        walletClient,
        quote: swapQuoteQuery.data,
        onProgress: (p) => {
          setSwapBusy(
            p.phase === "simulating"
              ? "Simulating swap & deposit…"
              : p.phase === "signing"
                ? "Confirm in wallet…"
                : "Waiting for confirmation…",
          );
        },
      });
      setSwapHash(res.originTxHash);
      flow.setInput("");
      await flow.context.refetch();
    } catch (err) {
      setSwapError(classifyTxError(err).message);
    } finally {
      setSwapBusy(null);
    }
  };

  return (
    <DepositFormView
      flow={flow}
      chainId={vault.chain_id}
      swap={{
        selectedToken,
        onSelectToken: (token) => {
          setSelectedToken(token);
          setSwapError(null);
          setSwapHash(null);
        },
        walletBalances: walletTokensQuery.data,
        isSwapMode,
        swapQuote: swapQuoteQuery.data,
        swapQuoteLoading: swapQuoteQuery.isLoading,
        swapQuoteError: swapQuoteQuery.isError,
        swapBusy,
        swapError,
        swapHash,
        onSwapSubmit: () => void handleSwapSubmit(),
        showTokenSelector: isUsdcVault,
      }}
    />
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
  const inputProblem =
    flow.parsed && !flow.parsed.ok && flow.parsed.reason !== "empty" ? AMOUNT_REASON_TEXT[flow.parsed.reason] : null;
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
            Amount{isSwapMode ? ` (${symbol} target)` : ""}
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
          {!isSwapMode && (
            <button
              type="button"
              disabled={running || max === 0n}
              onClick={() => flow.setInput(formatUnits(max, decimals))}
              className="rounded-md border border-border bg-surface-muted px-2 py-1 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
            >
              Max
            </button>
          )}
        </div>
        {(inputProblem || planProblem) && <p className="mt-1.5 text-xs text-red-700">{inputProblem ?? planProblem}</p>}
      </div>

      {isSwapMode && swap && (
        <div className="rounded-md border border-border-subtle bg-surface-muted/60 p-3 text-xs space-y-1">
          {swap.swapQuoteLoading ? (
            <p className="text-secondary">Fetching LI.FI swap quote ({swap.selectedToken.symbol} → {symbol})…</p>
          ) : swap.swapQuoteError ? (
            <p className="text-amber-900">
              No LI.FI swap route available for {swap.selectedToken.symbol} → {symbol} right now. Select USDC for direct deposit.
            </p>
          ) : swap.swapQuote ? (
            <>
              <div className="flex justify-between">
                <span className="text-secondary">Estimated spend</span>
                <span className="font-mono font-medium text-primary tabular-nums">
                  {exact(swap.swapQuote.originAmountIn, swap.selectedToken.decimals, swap.selectedToken.symbol)}
                </span>
              </div>
              {swap.swapQuote.estimatedFeeUsd && (
                <div className="flex justify-between">
                  <span className="text-secondary">Swap fee (est.)</span>
                  <span className="font-mono font-medium text-primary tabular-nums">
                    ${swap.swapQuote.estimatedFeeUsd}
                  </span>
                </div>
              )}
            </>
          ) : (
            <p className="text-secondary">
              Enter a {symbol} amount to quote {swap.selectedToken.symbol} → {symbol} via LI.FI.
            </p>
          )}
        </div>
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
        onClick={() => (isSwapMode && swap ? swap.onSwapSubmit() : void flow.submit())}
        className={primaryButton}
      >
        {swap?.swapBusy
          ? swap.swapBusy
          : flow.status.kind === "running"
            ? progressLabel(flow.status.progress)
            : isSwapMode && swap
              ? `Swap ${swap.selectedToken.symbol} & deposit`
              : flow.plan?.ok && flow.plan.needsApproval
                ? "Approve and deposit"
                : "Deposit"}
      </button>

      <div aria-live="polite" className="text-sm">
        {swap?.swapHash && (
          <p className="text-emerald-800">
            Swap &amp; deposit confirmed. <TxLink chainId={chainId} hash={swap.swapHash} />
          </p>
        )}
        {swap?.swapError && (
          <p role="alert" className="text-red-700">
            {swap.swapError}
          </p>
        )}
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
