import React from "react";

export function HeroSection() {
  return (
    <section className="relative w-full max-w-5xl mx-auto rounded-[32px] border border-border/80 bg-white/70 p-8 sm:p-14 text-center shadow-xs backdrop-blur-xs overflow-hidden">
      {/* Background Decorative Coin Vectors (Faint Watermarks) */}
      <div
        className="absolute -top-10 -left-10 w-48 h-48 opacity-[0.07] pointer-events-none select-none"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="50" cy="50" r="45" />
          <circle cx="50" cy="50" r="38" strokeDasharray="4 2" />
          <path d="M40 35h15a10 10 0 0 1 0 20H40v15h20M50 25v50" />
        </svg>
      </div>
      <div
        className="absolute -top-12 -right-8 w-56 h-56 opacity-[0.07] pointer-events-none select-none"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="50" cy="50" r="45" />
          <path d="M50 20 L25 50 L50 65 L75 50 Z" />
          <path d="M25 50 L50 80 L75 50" />
        </svg>
      </div>
      <div
        className="absolute -bottom-12 left-1/4 w-40 h-40 opacity-[0.05] pointer-events-none select-none"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="50" cy="50" r="45" />
          <path d="M35 30 L65 30 L50 70 Z" />
        </svg>
      </div>

      {/* Hero Card Content */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Top Badge: Live on <Etherlink logo> Etherlink */}
        <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-primary border border-border-subtle shadow-xs mb-6">
          <span className="h-2 w-2 rounded-full bg-positive animate-pulse" />
          <span className="text-secondary">Live on</span>
          {/* Etherlink Logo */}
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              className="text-[#2563EB]"
            >
              <rect width="24" height="24" rx="6" fill="#2563EB" />
              <path
                d="M7 12L12 7L17 12L12 17L7 12Z"
                fill="white"
              />
            </svg>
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

        {/* Bottom Token Stack Badge */}
        <div className="mt-8 inline-flex items-center gap-2">
          <div className="flex -space-x-2 overflow-hidden">
            {/* WETH Token Icon */}
            <div className="inline-block h-6 w-6 rounded-full bg-slate-900 ring-2 ring-white flex items-center justify-center text-[10px] text-white font-bold">
              Ξ
            </div>
            {/* USDC Token Icon */}
            <div className="inline-block h-6 w-6 rounded-full bg-blue-600 ring-2 ring-white flex items-center justify-center text-[10px] text-white font-bold">
              $
            </div>
            {/* WBTC Token Icon */}
            <div className="inline-block h-6 w-6 rounded-full bg-amber-500 ring-2 ring-white flex items-center justify-center text-[10px] text-white font-bold">
              ₿
            </div>
            {/* WXTZ Token Icon */}
            <div className="inline-block h-6 w-6 rounded-full bg-indigo-600 ring-2 ring-white flex items-center justify-center text-[10px] text-white font-bold">
              ꜩ
            </div>
          </div>

          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-secondary border border-border-subtle shadow-xs">
            And more
          </span>
        </div>
      </div>
    </section>
  );
}
