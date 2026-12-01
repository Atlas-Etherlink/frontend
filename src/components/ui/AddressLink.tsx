"use client";

import React, { useState } from "react";
import { explorerAddressUrl } from "@/lib/chain-config/explorer";
import { shortAddress } from "@/lib/utils/formatters";

/**
 * Address as identity: shortened text, full address in the accessible name and title,
 * a link to the chain's explorer, and a copy button.
 */
export function AddressLink({ address, chainId, label }: { address: string; chainId: number; label?: string }) {
  const [copied, setCopied] = useState(false);
  const url = explorerAddressUrl(chainId, address);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the full address is still in the title and link.
    }
  };

  const text = <span className="font-mono tabular-nums">{shortAddress(address)}</span>;

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-primary" title={address} translate="no">
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label ? `${label}: ` : ""}${address} on block explorer`}
          className="rounded underline decoration-border underline-offset-2 transition-colors hover:decoration-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {text}
        </a>
      ) : (
        text
      )}
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Address copied" : `Copy ${label ?? "address"}`}
        className="rounded p-0.5 text-muted transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
      >
        {copied ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3.5 w-3.5 text-positive">
            <path d="m5 12 5 5L20 7" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15V5a2 2 0 0 1 2-2h10" />
          </svg>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </span>
  );
}
