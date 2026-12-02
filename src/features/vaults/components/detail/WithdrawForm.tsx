"use client";

import React, { useId } from "react";
import { formatUnits } from "viem";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { AMOUNT_REASON_TEXT, withdrawableNow } from "@/lib/vault-actions";
import { useWithdrawFlow } from "../../hooks/useWithdrawFlow";
import type { VaultOpportunity } from "../../types";
import { ContextError, primaryButton, progressLabel, TxLink, WalletGate } from "./TxParts";

export type WithdrawFlow = ReturnType<typeof useWithdrawFlow>;

const exact = (amount: bigint, decimals: number, symbol: string) =>
  formatTokenAmount(amount, decimals, symbol, { compact: false });

export function WithdrawForm({ vault }: { vault: VaultOpportunity }) {
  const flow = useWithdrawFlow(vault);
  return <WithdrawFormView flow={flow} chainId={vault.chain_id} />;
}

/** Presentational. All chain calls live in `useWithdrawFlow`. */
export function WithdrawFormView({ flow, chainId }: { flow: WithdrawFlow; chainId: number }) {
  const inputId = useId();

  const gate = <WalletGate flow={flow} action="withdraw" />;
  if (!flow.ready || !flow.authenticated || !flow.account || flow.wrongNetwork) return gate;

  if (flow.context.isPending) return <p className="text-sm text-secondary">Reading your position…</p>;
  if (flow.context.isError || !flow.context.data) {
    return <ContextError error={flow.context.error} onRetry={() => void flow.context.refetch()} />;
  }

  const ctx = flow.context.data;
  const { assetDecimals: decimals, assetSymbol: symbol } = ctx;
  const running = flow.status.kind === "running";

  if (ctx.shareBalance === 0n && flow.status.kind !== "success") {
    return <p className="text-sm text-secondary">You have no position in this vault.</p>;
  }

  const available = withdrawableNow(ctx);
  const limited = available < ctx.positionAssets;
  const inputProblem =
    flow.parsed && !flow.parsed.ok && flow.parsed.reason !== "empty" ? AMOUNT_REASON_TEXT[flow.parsed.reason] : null;
  const planProblem =
    flow.plan && !flow.plan.ok
      ? flow.plan.issue === "exceeds-position"
        ? `Your position is ${exact(ctx.positionAssets, decimals, symbol)}.`
        : flow.plan.issue === "exceeds-liquidity"
          ? `Only ${exact(available, decimals, symbol)} can be withdrawn right now.`
          : "You have no position in this vault."
      : null;

  return (
    <div className="space-y-4">
      <dl className="space-y-1 text-xs text-secondary">
        <div className="flex justify-between">
          <dt>Your position</dt>
          <dd className="text-primary">{exact(ctx.positionAssets, decimals, symbol)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Withdrawable now</dt>
          <dd className="text-primary">{exact(available, decimals, symbol)}</dd>
        </div>
      </dl>

      {limited && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
          The vault&apos;s markets are heavily borrowed, so only part of your position can be withdrawn right now. The rest
          becomes available as borrowers repay or new deposits arrive.
        </p>
      )}

      {ctx.shareBalance > 0n && (
        <div>
          <label htmlFor={inputId} className="text-sm font-medium text-primary">
            Amount
          </label>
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
            <span className="text-sm text-secondary">{symbol}</span>
            <button
              type="button"
              disabled={running || available === 0n}
              onClick={() => flow.setInput(formatUnits(available, decimals))}
              className="rounded-md border border-border bg-surface-muted px-2 py-1 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
            >
              Max
            </button>
          </div>
          {(inputProblem || planProblem) && <p className="mt-1.5 text-xs text-red-700">{inputProblem ?? planProblem}</p>}
        </div>
      )}

      {flow.plan?.ok && (
        <p className="text-xs text-secondary">
          {flow.plan.full
            ? `Full exit: all your shares are redeemed${
                flow.preview.data !== undefined ? ` for about ${exact(flow.preview.data, decimals, symbol)}` : ""
              }.`
            : `You receive exactly ${flow.parsed?.ok ? exact(flow.parsed.value, decimals, symbol) : ""}.`}
        </p>
      )}

      {ctx.shareBalance > 0n && (
        <button
          type="button"
          disabled={!flow.plan?.ok || running}
          onClick={() => void flow.submit()}
          className={primaryButton}
        >
          {flow.status.kind === "running"
            ? progressLabel(flow.status.progress)
            : flow.plan?.ok && flow.plan.full
              ? "Withdraw everything"
              : "Withdraw"}
        </button>
      )}

      <div aria-live="polite" className="text-sm">
        {flow.status.kind === "running" && flow.status.progress.hash && (
          <p className="text-secondary">
            Waiting for confirmation. <TxLink chainId={chainId} hash={flow.status.progress.hash} />
          </p>
        )}
        {flow.status.kind === "success" && (
          <p className="text-emerald-800">
            {flow.status.full ? "Withdrawal confirmed. Your position is closed." : "Withdrawal confirmed."}{" "}
            <TxLink chainId={chainId} hash={flow.status.hash} />
          </p>
        )}
        {flow.status.kind === "error" && (
          <p role="alert" className="text-red-700">
            {flow.status.error.message} {flow.status.error.hash && <TxLink chainId={chainId} hash={flow.status.error.hash} />}
          </p>
        )}
      </div>
    </div>
  );
}
