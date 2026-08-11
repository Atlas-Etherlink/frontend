import React from "react";

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col items-center justify-center text-center py-20">
        <span className="inline-flex items-center gap-2 rounded-full bg-surface-muted px-4 py-1.5 text-xs font-semibold text-secondary border border-border-subtle mb-6">
          <span className="h-2 w-2 rounded-full bg-positive" />
          Morpho Vault V1.1 on Etherlink
        </span>

        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-primary max-w-3xl">
          Non-custodial yield opportunities on Etherlink
        </h1>

        <p className="mt-6 text-lg text-secondary max-w-2xl leading-relaxed">
          Compare net APY, risk tiers, and liquidity across reviewed MetaMorpho vaults. Deposit underlying assets and hold ERC-4626 shares directly in your wallet.
        </p>
      </div>
    </main>
  );
}
