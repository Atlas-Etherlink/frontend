"use client";

import Link from "next/link";
import React from "react";
import { useSystemStatus } from "@/lib/system-status/useSystemStatus";
import { NetworkMenu } from "./NetworkMenu";
import { StatusPill } from "./StatusPill";

const RESOURCE_LINKS = [
  { label: "Morpho docs", href: "https://docs.morpho.org" },
  { label: "Etherlink docs", href: "https://docs.etherlink.com" },
] as const;

export function Footer() {
  useSystemStatus();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="text-base font-semibold tracking-tight text-primary">Atlas</p>
            <p className="mt-2 text-sm text-secondary">
              Non-custodial Earn for Tezos X. You keep custody of your funds in your own wallet.
            </p>
          </div>

          <div className="flex gap-16">
            <nav aria-label="Atlas" className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-primary">Atlas</p>
              <Link href="/" className="text-sm text-secondary transition-colors duration-150 hover:text-primary">
                Markets
              </Link>
              <Link href="/portfolio" className="text-sm text-secondary transition-colors duration-150 hover:text-primary">
                Portfolio
              </Link>
            </nav>
            <nav aria-label="Resources" className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-primary">Resources</p>
              <Link href="/docs" className="text-sm text-secondary transition-colors hover:text-primary">
                Documentation
              </Link>
              <Link href="/faq" className="text-sm text-secondary transition-colors hover:text-primary">
                FAQ
              </Link>
              {RESOURCE_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-secondary transition-colors hover:text-primary"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start gap-4 border-t border-border-subtle pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill />
            <NetworkMenu />
          </div>
          <p className="text-xs text-muted">© {year} Atlas. Yields are variable and not guaranteed.</p>
        </div>
      </div>
    </footer>
  );
}
