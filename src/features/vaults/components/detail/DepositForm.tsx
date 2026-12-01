"use client";

import React, { useId } from "react";
import { formatUnits } from "viem";
import { explorerTxUrl } from "@/lib/chain-config/explorer";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { ACKNOWLEDGEMENT_POINTS, AMOUNT_REASON_TEXT, type DepositProgress } from "@/lib/vault-actions";
import { useDepositFlow } from "../../hooks/useDepositFlow";
import type { VaultOpportunity } from "../../types";

export type DepositFlow = ReturnType<typeof useDepositFlow>;

const exact = (amount: bigint, decimals: number, symbol: string) =>
  formatTokenAmount(amount, decimals, symbol, { compact: false });

function progressLabel(progress: DepositProgress): string {
  if (progress.phase === "simulating") return "Checking the transaction…";
  if (progress.step === "approve") return progress.phase === "signing" ? "Confirm the approval in your wallet…" : "Approving…";
  return progress.phase === "signing" ? "Confirm the deposit in your wallet…" : "Depositing…";
}

const primaryButton =
  "w-full rounded-full bg-primary px-5 py-2.5 font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer";

function TxLink({ chainId, hash, label }: { chainId: number; hash: string; label: string }) {
  const url = explorerTxUrl(chainId, hash);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
      {label}
    </a>
  );
}

export function DepositForm({ vault }: { vault: VaultOpportunity }) {
  const flow = useDepositFlow(vault);
  return <DepositFormView flow={flow} chainId={vault.chain_id} />;
}

/** Presentational. All chain calls live in `useDepositFlow`. */
export function DepositFormView({ flow, chainId }: { flow: DepositFlow; chainId: number }) {
  const inputId = useId();
  const ackId = useId();

  if (!flow.ready) return <p className="text-sm text-secondary">Loading wallet…</p>;

  if (!flow.authenticated || !flow.account) {
    return (
      <button type="button" onClick={() => flow.login()} className={primaryButton}>
        Connect wallet to deposit
      </button>
    );
  }

  if (flow.wrongNetwork) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-secondary">Your wallet is on another network. Deposits run on Tezos X mainnet.</p>
        <button type="button" onClick={() => void flow.switchNetwork()} className={primaryButton}>
          Switch to Tezos X mainnet
        </button>
      </div>
    );
  }

  if (flow.context.isPending) return <p className="text-sm text-secondary">Reading your balance…</p>;

  if (flow.context.isError || !flow.context.data) {
    const mismatch = flow.context.error?.name === "AssetMismatchError";
    return (
      <div role="alert" className="space-y-3 text-sm text-secondary">
        <p>
          {mismatch
            ? "This vault's on-chain asset doesn't match the Atlas registry. Deposits are blocked for safety."
            : "Couldn't read your balance from Tezos X. Nothing was sent."}
        </p>
        {!mismatch && (
          <button type="button" onClick={() => void flow.context.refetch()} className="font-semibold text-primary underline">
            Retry
          </button>
        )}
      </div>
    );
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
        <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-border bg-surface px-3 py-2 focus-within:border-primary">
          <input
            id={inputId}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={flow.input}
            disabled={running}
            aria-invalid={Boolean(inputProblem || planProblem)}
            onChange={(e) => flow.setInput(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-lg text-primary outline-none"
          />
          <span className="text-sm text-secondary">{symbol}</span>
          <button
            type="button"
            disabled={running || max === 0n}
            onClick={() => flow.setInput(formatUnits(max, decimals))}
            className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-primary disabled:opacity-40 cursor-pointer"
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
            <dd className="text-primary">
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
        <div className="rounded-2xl bg-surface-muted p-3 text-xs text-secondary">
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
            Waiting for confirmation. <TxLink chainId={chainId} hash={flow.status.progress.hash} label="View transaction" />
          </p>
        )}
        {flow.status.kind === "success" && (
          <p className="text-emerald-800">
            Deposit confirmed: {exact(flow.status.amount, decimals, symbol)}.{" "}
            <TxLink chainId={chainId} hash={flow.status.hash} label="View transaction" />
          </p>
        )}
        {flow.status.kind === "error" && (
          <p role="alert" className="text-red-700">
            {flow.status.error.message}{" "}
            {flow.status.error.hash && <TxLink chainId={chainId} hash={flow.status.error.hash} label="View transaction" />}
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
