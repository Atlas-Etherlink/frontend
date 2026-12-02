"use client";

import React, { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";

interface MyAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  address: string;
  onLogout?: (() => void) | undefined;
}

const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function MyAccountModal({
  isOpen,
  onClose,
  address,
  onLogout,
}: MyAccountModalProps) {
  const [activeTab, setActiveTab] = useState<"positions" | "activity">("positions");
  const [copied, setCopied] = useState(false);
  const isClient = useIsClient();

  if (!isOpen || !isClient) return null;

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

  const modalContent = (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 z-100 bg-black/40"
        onClick={onClose}
      />

      <div
        className="relative z-101 w-full max-w-md rounded-lg border border-border bg-surface p-5 text-primary shadow-popover"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-account-heading"
      >
        <div className="flex items-center justify-between pb-4">
          <h2 id="my-account-heading" className="text-lg font-semibold text-primary">
            My Account
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (onLogout) onLogout();
                onClose();
              }}
              title="Disconnect Wallet"
              aria-label="Disconnect Wallet"
              className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-muted text-secondary transition-colors duration-150 hover:bg-surface-hover hover:text-primary cursor-pointer"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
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
        </div>

        <div className="border-y border-border-subtle py-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-secondary">
                Portfolio value
              </div>
              <div className="mt-1 text-lg font-semibold text-primary">
                Unavailable
              </div>
              <p className="mt-0.5 text-xs text-muted">
                USD totals are not calculated yet.
              </p>
            </div>

            <Link
              href="/portfolio"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-accent"
            >
              View Portfolio
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </Link>
          </div>

          <div className="mt-3 inline-flex items-center gap-2 rounded-md border border-border-subtle bg-surface-muted/60 px-2.5 py-1 text-xs text-primary">
            <Image
              src="/tokens/etherlink.svg"
              alt="Etherlink"
              width={14}
              height={14}
              className="rounded-full"
            />
            <span className="font-mono">{shortenedAddress}</span>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy Address"
              aria-label="Copy Address"
              className="text-secondary transition-colors duration-150 hover:text-primary cursor-pointer"
            >
              {copied ? (
                <span className="font-sans text-[10px] text-positive">Copied</span>
              ) : (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4 flex border-b border-border text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("positions")}
            className={`-mb-px flex-1 border-b-2 py-2 transition-colors duration-150 cursor-pointer ${
              activeTab === "positions"
                ? "border-primary text-primary"
                : "border-transparent text-secondary hover:text-primary"
            }`}
          >
            Positions
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`-mb-px flex-1 border-b-2 py-2 transition-colors duration-150 cursor-pointer ${
              activeTab === "activity"
                ? "border-primary text-primary"
                : "border-transparent text-secondary hover:text-primary"
            }`}
          >
            Activity
          </button>
        </div>

        <div className="py-6">
          {activeTab === "positions" ? (
            <div className="space-y-3">
              <p className="text-sm text-secondary">
                Open the Portfolio page to inspect your current on-chain vault balances, or browse approved markets.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/portfolio"
                  onClick={onClose}
                  className="inline-flex items-center rounded-md bg-brand-black px-3.5 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover"
                >
                  Open Portfolio
                </Link>
                <Link
                  href="/"
                  onClick={onClose}
                  className="inline-flex items-center rounded-md border border-border bg-surface px-3.5 py-2 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted"
                >
                  Explore markets
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-secondary">
              Activity history is not indexed for Tezos X yet. Inspect confirmed transactions on the Etherlink block explorer.
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
