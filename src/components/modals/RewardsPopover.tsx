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
      {/* Invisible backdrop to dismiss on click outside */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute right-0 top-full mt-2 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-3xl bg-white p-6 shadow-2xl border border-border/80 text-primary animate-in fade-in zoom-in-95 duration-150">
        {/* Header Title */}
        <div className="pb-2">
          <h2 className="font-serif text-2xl font-normal text-primary">
            Rewards
          </h2>
        </div>

        {/* Empty State Content */}
        <div className="py-6 text-center flex flex-col items-center justify-center">
          {/* Concentric Circular Ring Container */}
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-canvas/80 border border-border-subtle mb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-border-subtle shadow-2xs">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-secondary opacity-70"
              >
                <polyline points="20 12 20 22 4 22 4 12" />
                <rect x="2" y="7" width="20" height="5" />
                <line x1="12" y1="22" x2="12" y2="7" />
                <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
              </svg>
            </div>
          </div>

          <h3 className="font-serif text-base font-normal text-primary">
            No claimable rewards
          </h3>
          <p className="mt-1.5 max-w-xs text-xs text-secondary leading-relaxed">
            Once you have rewards, you will be able to claim them here.
          </p>

          {/* Disabled Action Button */}
          <button
            disabled
            className="mt-6 w-full rounded-full bg-neutral py-2.5 text-xs font-semibold text-secondary cursor-not-allowed transition-colors"
          >
            Claim Rewards
          </button>

          <p className="mt-3 text-[11px] text-secondary/80">
            Rewards are distributed weekly
          </p>
        </div>
      </div>
    </>
  );
}
