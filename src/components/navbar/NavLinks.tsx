"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

export function NavLinks() {
  const pathname = usePathname() ?? "/";

  const isPortfolio = pathname.startsWith("/portfolio");
  const isMarkets = pathname === "/" || pathname.startsWith("/markets") || pathname.startsWith("/vaults");

  return (
    <nav className="inline-flex items-center gap-1" aria-label="Main Navigation">
      <Link
        href="/"
        aria-current={isMarkets ? "page" : undefined}
        className={`inline-flex h-14 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors duration-150 ${
          isMarkets
            ? "border-primary text-primary"
            : "border-transparent text-secondary hover:text-primary"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
          <path d="M2 7h20" />
        </svg>
        <span>Markets</span>
      </Link>

      <Link
        href="/portfolio"
        aria-current={isPortfolio ? "page" : undefined}
        className={`inline-flex h-14 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors duration-150 ${
          isPortfolio
            ? "border-primary text-primary"
            : "border-transparent text-secondary hover:text-primary"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="18" height="14" x="3" y="5" rx="2" />
          <path d="M3 10h18" />
          <path d="M7 15h.01" />
        </svg>
        <span>Portfolio</span>
      </Link>
    </nav>
  );
}
