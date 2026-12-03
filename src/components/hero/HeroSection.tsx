import React from "react";

export function HeroSection() {
  return (
    <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary">
          Markets
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Reviewed non-custodial Morpho vaults on Tezos X. Transactions settle directly on the{" "}
          <a
            href="https://morpho.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-accent"
          >
            Morpho protocol
          </a>
          .
        </p>
      </div>

      <div className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-secondary sm:self-auto">
        <img
          src="/tokens/etherlink.svg"
          alt="Etherlink"
          className="h-3.5 w-3.5 object-contain"
        />
        <span>Tezos X EVM · Chain 42793</span>
      </div>
    </header>
  );
}
