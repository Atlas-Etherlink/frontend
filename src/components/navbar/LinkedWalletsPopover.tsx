"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useTezosAccount } from "@/store/tezos-account";

interface LinkedWalletsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  address: string;
  walletName?: string;
  onLogout?: (() => void) | undefined;
  onOpenTezosModal?: (() => void) | undefined;
}

function shortTz(addr: string): string {
  return addr.length > 12 ? `${addr.slice(0, 7)}...${addr.slice(-4)}` : addr;
}

export function LinkedWalletsPopover({
  isOpen,
  onClose,
  address,
  walletName = "MetaMask",
  onLogout,
  onOpenTezosModal,
}: LinkedWalletsPopoverProps) {
  const [copied, setCopied] = useState(false);
  const tezosAccount = useTezosAccount();

  if (!isOpen) return null;

  const hasTezos = Boolean(tezosAccount.tezosAddress && tezosAccount.evmAlias);
  const linkedCount = hasTezos ? 2 : 1;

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
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute right-0 top-full z-50 mt-1.5 w-72 rounded-lg border border-border bg-surface p-3.5 text-primary shadow-popover">
        <div className="flex items-center justify-between pb-3">
          <div className="text-xs font-medium text-secondary">
            Linked wallets · {linkedCount}
          </div>

          <button
            type="button"
            onClick={() => {
              if (onLogout) onLogout();
              onClose();
            }}
            title="Disconnect Wallet"
            aria-label="Disconnect Wallet"
            className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-muted text-secondary transition-colors duration-150 hover:bg-surface-hover hover:text-primary cursor-pointer"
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
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>

        <div className="mb-1.5 px-0.5 text-[11px] font-medium text-secondary">
          {walletName}
        </div>

        <div className="flex items-center gap-3 rounded-md border border-border-subtle bg-surface-muted/60 p-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface border border-border-subtle">
            <Image
              src="/tokens/etherlink.svg"
              alt="Wallet Emblem"
              width={16}
              height={16}
              className="rounded-full"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold leading-tight text-primary">
              Primary
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-secondary">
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
                    width="11"
                    height="11"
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
        </div>

        {hasTezos && tezosAccount.tezosAddress && tezosAccount.evmAlias && (
          <div className="mt-2.5">
            <div className="mb-1.5 px-0.5 text-[11px] font-medium text-secondary">
              Tezos X (NAC)
            </div>
            <div className="flex items-center gap-3 rounded-md border border-border-subtle bg-surface-muted/60 p-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface border border-border-subtle">
                <Image
                  src="/tokens/xtz.svg"
                  alt="Tezos Emblem"
                  width={16}
                  height={16}
                  className="rounded-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold leading-tight text-primary font-mono">
                  {shortTz(tezosAccount.tezosAddress)}
                </div>
                <div className="mt-0.5 truncate font-mono text-[11px] text-secondary">
                  Alias: {tezosAccount.evmAlias.slice(0, 6)}...{tezosAccount.evmAlias.slice(-4)}
                </div>
              </div>
            </div>
          </div>
        )}

        {onOpenTezosModal && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTezosModal();
            }}
            className="mt-3 inline-flex h-8 w-full items-center justify-center rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-primary transition-colors duration-150 hover:bg-surface-muted cursor-pointer"
          >
            {hasTezos ? "Manage Tezos (tz1)" : "Link Tezos (tz1) Account"}
          </button>
        )}
      </div>
    </>
  );
}
