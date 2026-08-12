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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-border/80 text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-2">
          <h2 className="font-serif text-2xl font-normal text-primary">
            Rewards
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas hover:bg-neutral transition-colors text-secondary hover:text-primary"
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
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Empty State Content */}
        <div className="py-8 text-center flex flex-col items-center justify-center">
          {/* Concentric Circular Ring Container */}
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-canvas/80 border border-border-subtle mb-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white border border-border-subtle shadow-2xs">
              <svg
                width="24"
                height="24"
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

          <h3 className="font-serif text-lg font-normal text-primary">
            No claimable rewards
          </h3>
          <p className="mt-2 max-w-xs text-xs text-secondary leading-relaxed">
            Once you have rewards, you will be able to claim them here.
          </p>

          {/* Disabled Action Button */}
          <button
            disabled
            className="mt-8 w-full rounded-full bg-border-subtle py-3 text-xs font-semibold text-secondary cursor-not-allowed transition-colors"
          >
            Claim Rewards
          </button>

          <p className="mt-3 text-[11px] text-secondary/80">
            Rewards are distributed weekly
          </p>
        </div>
      </div>
    </div>
  );
}
