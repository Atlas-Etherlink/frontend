"use client";

import React, { useId } from "react";
import { formatUnits } from "viem";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { ACKNOWLEDGEMENT_POINTS, AMOUNT_REASON_TEXT } from "@/lib/vault-actions";
import { useDepositFlow } from "../../hooks/useDepositFlow";
import type { VaultOpportunity } from "../../types";
import { ContextError, primaryButton, progressLabel, TxLink, WalletGate } from "./TxParts";

export type DepositFlow = ReturnType<typeof useDepositFlow>;

const exact = (amount: bigint, decimals: number, symbol: string) =>
  formatTokenAmount(amount, decimals, symbol, { compact: false });

export function DepositForm({ vault }: { vault: VaultOpportunity }) {
  const flow = useDepositFlow(vault);
  return <DepositFormView flow={flow} chainId={vault.chain_id} />;
}

/** Presentational. All chain calls live in `useDepositFlow`. */
export function DepositFormView({ flow, chainId }: { flow: DepositFlow; chainId: number }) {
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
  const running = flow.status.kind === "running";
  const max = ctx.assetBalance < ctx.maxDeposit ? ctx.assetBalance : ctx.maxDeposit;
  const inputProblem =
    flow.parsed && !flow.parsed.ok && flow.parsed.reason !== "empty" ? AMOUNT_REASON_TEXT[flow.parsed.reason] : null;
  const planProblem =
    flow.plan && !flow.plan.ok
      ? flow.plan.issue === "exceeds-balance"
        ? `You have ${exact(ctx.assetBalance, decimals, symbol)}.`
        : `The vault accepts at most ${exact(ctx.maxDeposit, decimals, symbol)} right now.`
      : null;
  const ready = flow.plan?.ok === true && flow.acknowledged && !running;
  const amount = flow.parsed?.ok ? flow.parsed.value : null;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor={inputId} className="text-sm font-medium text-primary">
            Amount
          </label>
          <span className="text-xs text-muted">Wallet: {exact(ctx.assetBalance, decimals, symbol)}</span>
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
          <span className="text-sm text-secondary">{symbol}</span>
          <button
            type="button"
            disabled={running || max === 0n}
            onClick={() => flow.setInput(formatUnits(max, decimals))}
            className="rounded-md border border-border bg-surface-muted px-2 py-1 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
          >
            Max
          </button>
        </div>
        {(inputProblem || planProblem) && <p className="mt-1.5 text-xs text-red-700">{inputProblem ?? planProblem}</p>}
      </div>

      {flow.plan?.ok && (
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

      <button type="button" disabled={!ready} onClick={() => void flow.submit()} className={primaryButton}>
        {flow.status.kind === "running"
          ? progressLabel(flow.status.progress)
          : flow.plan?.ok && flow.plan.needsApproval
            ? "Approve and deposit"
            : "Deposit"}
      </button>

      <div aria-live="polite" className="text-sm">
        {flow.status.kind === "running" && flow.status.progress.hash && (
          <p className="text-secondary">
            Waiting for confirmation. <TxLink chainId={chainId} hash={flow.status.progress.hash} />
          </p>
        )}
        {flow.status.kind === "success" && (
          <p className="text-emerald-800">
            Deposit confirmed: {exact(flow.status.amount, decimals, symbol)}.{" "}
            <TxLink chainId={chainId} hash={flow.status.hash} />
          </p>
        )}
        {flow.status.kind === "error" && (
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
