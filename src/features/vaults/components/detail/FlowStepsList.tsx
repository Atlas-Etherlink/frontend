"use client";

import React from "react";
import { explorerTxUrl } from "@/lib/chain-config/explorer";

export type StepStatus = "pending" | "loading" | "success" | "error";

export interface FlowStepItem {
  id: string;
  title: string;
  detail?: string | undefined;
  status: StepStatus;
  txHash?: string | undefined;
  chainId?: number | undefined;
  errorMessage?: string | undefined;
}

function StepIcon({ status, index }: { status: StepStatus; index: number }) {
  if (status === "loading") {
    return (
      <span
        aria-label="In progress"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent-light"
      >
        <svg
          className="h-3.5 w-3.5 animate-spin text-accent"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
          <path
            className="opacity-95"
            d="M21 12a9 9 0 0 0-9-9"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  if (status === "success") {
    return (
      <span
        aria-label="Completed"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (status === "error") {
    return (
      <span
        aria-label="Failed"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-white"
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-label="Pending"
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-[11px] font-semibold tabular-nums text-secondary"
    >
      {index + 1}
    </span>
  );
}

/**
 * Reusable vertical multi-step transaction tracker with loading, success, error, and pending icons.
 */
export function FlowStepsList({ steps }: { steps: FlowStepItem[] }) {
  return (
    <ol aria-label="Transaction steps" className="space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const txUrl =
          step.txHash && step.chainId ? explorerTxUrl(step.chainId, step.txHash) : null;

        return (
          <li key={step.id} className="relative flex gap-3 pb-3.5 last:pb-0">
            {!isLast && (
              <span
                aria-hidden="true"
                className={`absolute left-[11px] top-6 h-[calc(100%-24px)] w-px ${
                  step.status === "success" ? "bg-emerald-300" : "bg-border"
                }`}
              />
            )}
            <StepIcon status={step.status} index={index} />
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-xs font-semibold leading-snug ${
                    step.status === "error"
                      ? "text-red-700"
                      : step.status === "pending"
                        ? "text-secondary"
                        : "text-primary"
                  }`}
                >
                  {step.title}
                </p>
                {txUrl && (
                  <a
                    href={txUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-[11px] font-medium text-accent underline underline-offset-2"
                  >
                    View tx ↗
                  </a>
                )}
              </div>
              {step.detail && step.status !== "error" && (
                <p className="mt-0.5 text-[11px] leading-snug text-secondary">{step.detail}</p>
              )}
              {step.status === "error" && step.errorMessage && (
                <p role="alert" className="mt-0.5 text-[11px] leading-snug text-red-700">
                  {step.errorMessage}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
