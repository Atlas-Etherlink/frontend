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
  const [activeTab, setActiveTab] = useState<"positions" | "collaterals" | "activity">("positions");
  const [showValue, setShowValue] = useState(true);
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
    <div className="fixed inset-0 z-100 flex justify-end">
      {/* Dark Overlay Backdrop */}
      <div
        className="fixed inset-0 z-100 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Right Slide-over Drawer Panel */}
      <div
        className="relative z-101 h-full w-full max-w-md bg-white p-6 shadow-2xl border-l border-border/80 overflow-y-auto animate-in slide-in-from-right duration-200 flex flex-col justify-between text-primary"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div>
          {/* Modal Header */}
          <div className="flex items-center justify-between pb-4">
            <h2 className="font-serif text-2xl font-normal text-primary">
              My Account
            </h2>
            <div className="flex items-center gap-2">
              {/* Logout / Disconnect Button */}
              <button
                onClick={() => {
                  if (onLogout) onLogout();
                  onClose();
                }}
                title="Disconnect Wallet"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas hover:bg-neutral transition-colors text-secondary hover:text-primary"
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
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
              {/* Close Button */}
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
          </div>

          {/* Portfolio Value Summary Card */}
          <div className="rounded-2xl border border-border-subtle bg-canvas/60 p-5 bg-dot-pattern">
            {/* Top row: Label & Receive Funds button */}
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-secondary">
                  <span>Portfolio value</span>
                  <button
                    onClick={() => setShowValue(!showValue)}
                    className="text-secondary hover:text-primary transition-colors"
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
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </div>
                <div className="mt-1 text-2xl font-semibold text-primary">
                  {showValue ? "$0.00" : "••••••"}
                </div>
              </div>

              <button className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-white shadow-xs hover:opacity-90 transition-opacity">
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
                  <polyline points="17 1 21 5 17 9" />
                  <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                  <polyline points="7 23 3 19 7 15" />
                  <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                </svg>
                Receive Funds
              </button>
            </div>

            {/* Middle row: Address pill & View Portfolio link */}
            <div className="mt-4 flex items-center justify-between pt-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-white px-3 py-1 text-xs font-medium text-primary shadow-2xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F5EDE3]">
                  <Image
                    src="/tokens/etherlink.svg"
                    alt="Etherlink"
                    width={12}
                    height={12}
                    className="rounded-full"
                  />
                </span>
                <span>{shortenedAddress}</span>
                <button
                  onClick={handleCopy}
                  title="Copy Address"
                  className="text-secondary hover:text-primary transition-colors ml-0.5"
                >
                  {copied ? (
                    <span className="text-[10px] text-positive">Copied!</span>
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
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  )}
                </button>
              </div>

              <Link
                href="/portfolio"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:text-primary transition-colors"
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
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </Link>
            </div>

            {/* Bottom sub-metrics: Assets & Debt */}
            <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border-subtle/60 pt-3">
              <div>
                <div className="text-xs font-medium text-secondary">Assets</div>
                <div className="text-sm font-semibold text-primary">$0.00</div>
              </div>
              <div>
                <div className="text-xs font-medium text-secondary">Debt</div>
                <div className="text-sm font-semibold text-primary">$0.00</div>
              </div>
            </div>
          </div>

          {/* Segmented Control Tabs */}
          <div className="mt-5 flex items-center justify-between rounded-full bg-canvas p-1 text-xs font-medium border border-border-subtle">
            <button
              onClick={() => setActiveTab("positions")}
              className={`flex-1 rounded-full py-2 transition-all inline-flex items-center justify-center gap-1.5 ${
                activeTab === "positions"
                  ? "bg-white text-primary shadow-xs font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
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
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
              Positions
            </button>
            <button
              onClick={() => setActiveTab("collaterals")}
              className={`flex-1 rounded-full py-2 transition-all inline-flex items-center justify-center gap-1.5 ${
                activeTab === "collaterals"
                  ? "bg-white text-primary shadow-xs font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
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
                <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0" />
                <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v6" />
                <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8" />
                <path d="M18 8a2 2 0 0 1 2 2v4a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.8-5.6-2.4l-2.8-4.2a2 2 0 0 1 2.8-2.8l2.6 1.7" />
              </svg>
              Collaterals
            </button>
            <button
              onClick={() => setActiveTab("activity")}
              className={`flex-1 rounded-full py-2 transition-all inline-flex items-center justify-center gap-1.5 ${
                activeTab === "activity"
                  ? "bg-white text-primary shadow-xs font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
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
                <polyline points="17 1 21 5 17 9" />
                <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                <polyline points="7 23 3 19 7 15" />
                <path d="M21 13v2a4 4 0 0 1-4 4H3" />
              </svg>
              Activity
            </button>
          </div>

          {/* Tab Content (Empty State) */}
          <div className="py-12 text-center flex flex-col items-center justify-center">
            {/* Faint Circle Icon */}
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-canvas border border-border-subtle mb-4">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-secondary opacity-60"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>

            <h3 className="font-serif text-lg font-normal text-primary">
              No active positions
            </h3>
            <p className="mt-1 text-xs text-secondary">
              Positions will appear here.
            </p>

            <Link
              href="/"
              onClick={onClose}
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-90 transition-opacity"
            >
              Explore markets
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
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
