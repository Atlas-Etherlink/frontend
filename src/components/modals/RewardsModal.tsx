"use client";

import React from "react";

interface RewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RewardsModal({ isOpen, onClose }: RewardsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="relative w-full max-w-sm rounded-lg border border-border bg-surface p-5 text-primary shadow-popover"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-base font-semibold text-primary">
            Rewards
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-muted text-secondary transition-colors duration-150 hover:bg-surface-hover hover:text-primary cursor-pointer"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="space-y-4 border-t border-border-subtle pt-4">
          <div>
            <h3 className="text-sm font-medium text-primary">
              No claimable rewards
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-secondary">
              External reward claims are not enabled on Tezos X yet.
            </p>
          </div>

          <button
            type="button"
            disabled
            className="w-full rounded-md bg-surface-muted py-2 text-xs font-medium text-muted cursor-not-allowed"
          >
            Claim Rewards
          </button>
        </div>
      </div>
    </div>
  );
}
