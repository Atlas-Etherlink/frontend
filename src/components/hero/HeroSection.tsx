import Image from "next/image";
import React from "react";

export function HeroSection() {
  return (
    <section className="relative w-full max-w-5xl mx-auto rounded-[32px] border border-border/80 bg-white/70 p-8 sm:p-14 text-center shadow-xs backdrop-blur-xs overflow-hidden">
      {/* Background Decorative Token Watermarks (Matching Token Logos) */}
      
      {/* Top-Left: USDC Token Watermark */}
      <div
        className="absolute -top-12 -left-12 w-64 h-64 opacity-[0.06] pointer-events-none select-none text-primary"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="50" cy="50" r="46" />
          <path d="M38 22C27 26.5 19 37.5 19 50c0 12.5 8 23.5 19 28" strokeDasharray="3 2" />
          <path d="M62 22C73 26.5 81 37.5 81 50c0 12.5-8 23.5-19 28" strokeDasharray="3 2" />
          <path d="M50 16v68M60 33c0-5.5-4.5-9-10-9s-10 3.5-10 9c0 7 5.5 10 10 12c4.5 2 10 5 10 12c0 5.5-4.5 9-10 9c-6.5 0-10-4.5-10-10" />
        </svg>
      </div>

      {/* Top-Right: Ethereum Diamond Watermark */}
      <div
        className="absolute -top-16 -right-12 w-72 h-72 opacity-[0.06] pointer-events-none select-none text-primary"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="50" cy="50" r="46" />
          <path d="M50 15 L22 50 L50 66 L78 50 Z" />
          <path d="M50 15 L50 66 M22 50 L78 50" />
          <path d="M22 50 L50 85 L78 50 M50 66 L50 85" />
        </svg>
      </div>

      {/* Bottom-Left: Tezos (tz) Watermark */}
      <div
        className="absolute -bottom-16 left-6 w-56 h-56 opacity-[0.05] pointer-events-none select-none text-primary"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="50" cy="50" r="46" />
          <path d="M30 28.5h12.5V16c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v12.5h20c1.1 0 2 .9 2 2v3.5c0 1.1-.9 2-2 2H50.5v17.8c0 4.8 2.6 7.2 7.8 7.2 3.1 0 5.6-1 7.2-2.6" />
          <path d="M48.5 34H70L49.5 54H68" />
        </svg>
      </div>

      {/* Bottom-Right: Bitcoin (BTC) Watermark */}
      <div
        className="absolute -bottom-16 -right-10 w-60 h-60 opacity-[0.05] pointer-events-none select-none text-primary"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="50" cy="50" r="46" />
          <g transform="rotate(14 50 50)">
            <path d="M66 41.5c1-6.5-4-10-10.8-12.3l2.2-8.8-5.3-1.3-2.1 8.5c-1.4-.3-2.9-.7-4.4-1l2.1-8.5-5.3-1.3-2.2 8.8c-1.2-.3-2.4-.6-3.5-.9l-7.3-1.8-1.4 5.6s3.9.9 3.8.9c2.1.5 2.5 2 2.2 3.2l-2.6 10.3c.2 0 .4.1.6.2l-.6-.1-3.6 14.5c-.3.7-1 1.8-2.6 1.4 0 0-3.8-.9-3.8-.9l-2.7 6.2 6.9 1.7c1.3.3 2.6.7 3.8 1l-2.2 9 5.3 1.3 2.2-8.8c1.5.4 2.9.7 4.4 1l-2.2 8.8 5.3 1.3 2.2-8.8c9.1 1.7 15.9.9 18.8-7.2 2.3-6.5-.1-10.2-4.8-12.6 3.4-.8 6-3 6.7-7.8z" />
          </g>
        </svg>
      </div>

      {/* Hero Card Content */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Top Badge: Live on <Etherlink logo> Etherlink */}
        <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-primary border border-border-subtle shadow-xs mb-6">
          <span className="h-2 w-2 rounded-full bg-positive animate-pulse" />
          <span className="text-secondary">Live on</span>
          {/* Official Etherlink Logo & Name */}
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
            <Image
              src="/tokens/etherlink.svg"
              alt="Etherlink Logo"
              width={16}
              height={16}
              className="w-4 h-4 rounded-sm"
            />
            Etherlink
          </span>
        </div>

        {/* Main Heading: Earn on Etherlink */}
        <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-tight text-primary max-w-3xl leading-[1.1]">
          Earn on Etherlink
        </h1>

        {/* Subtitle with morpho.org link */}
        <p className="mt-5 text-sm sm:text-base text-secondary max-w-2xl leading-relaxed">
          All markets are fully non-custodial. Transactions settle on the{" "}
          <a
            href="https://morpho.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-medium text-primary hover:text-accent transition-colors inline-flex items-center gap-0.5"
          >
            Morpho protocol
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="inline-block opacity-70"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
          .
        </p>

        {/* Bottom Token Stack Badge with Official Token SVG Images */}
        <div className="mt-8 inline-flex items-center gap-2">
          <div className="flex -space-x-2 overflow-hidden items-center">
            <Image
              src="/tokens/eth.svg"
              alt="ETH"
              width={24}
              height={24}
              className="w-6 h-6 rounded-full ring-2 ring-white"
            />
            <Image
              src="/tokens/usdc.svg"
              alt="USDC"
              width={24}
              height={24}
              className="w-6 h-6 rounded-full ring-2 ring-white"
            />
            <Image
              src="/tokens/wbtc.svg"
              alt="WBTC"
              width={24}
              height={24}
              className="w-6 h-6 rounded-full ring-2 ring-white"
            />
            <Image
              src="/tokens/wxtz.svg"
              alt="WXTZ"
              width={24}
              height={24}
              className="w-6 h-6 rounded-full ring-2 ring-white"
            />
          </div>

          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-secondary border border-border-subtle shadow-xs">
            And more
          </span>
        </div>
      </div>
    </section>
  );
}
