"use client";

import React, { useState } from "react";
import Image from "next/image";

interface LinkedWalletsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  address: string;
  walletName?: string;
  onLogout?: (() => void) | undefined;
}

export function LinkedWalletsPopover({
  isOpen,
  onClose,
  address,
  walletName = "MetaMask",
  onLogout,
}: LinkedWalletsPopoverProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const shortenedAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "0x75B1...804d";

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      {/* Invisible backdrop to dismiss on click outside */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl bg-white p-4 shadow-xl border border-border/80 text-primary animate-in fade-in zoom-in-95 duration-150">
        {/* Header Row */}
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-1 text-xs font-medium text-secondary">
            <span>Linked wallets · 1</span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-secondary/70"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Add Wallet Button */}
            <button
              title="Link Another Wallet"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-canvas hover:bg-neutral transition-colors text-secondary hover:text-primary"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>

            {/* Disconnect Button */}
            <button
              onClick={() => {
                if (onLogout) onLogout();
                onClose();
              }}
              title="Disconnect Wallet"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-canvas hover:bg-neutral transition-colors text-secondary hover:text-primary"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Wallet Type Subtitle */}
        <div className="text-[11px] font-medium text-secondary mb-1.5 px-0.5">
          {walletName}
        </div>

        {/* Active Wallet Card */}
        <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-canvas/80 p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5EDE3]">
            <Image
              src="/tokens/etherlink.svg"
              alt="Wallet Emblem"
              width={18}
              height={18}
              className="rounded-full"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-primary leading-tight">
              Primary
            </div>
            <div className="flex items-center gap-1.5 text-xs text-secondary mt-0.5">
              <span className="font-mono">{shortenedAddress}</span>
              <button
                onClick={handleCopy}
                title="Copy Address"
                className="text-secondary hover:text-primary transition-colors"
              >
                {copied ? (
                  <span className="text-[10px] text-positive font-sans">Copied</span>
                ) : (
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
