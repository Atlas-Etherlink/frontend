"use client";

import React from "react";

interface RewardsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RewardsPopover({ isOpen, onClose }: RewardsPopoverProps) {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute right-0 top-full z-50 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-4 text-primary shadow-popover">
        <h2 className="text-base font-semibold text-primary">
          Rewards
        </h2>

        <div className="mt-3 space-y-3 border-t border-border-subtle pt-3">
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
    </>
  );
}
