import React from "react";
import { formatCurrency } from "@/lib/utils/formatters";

interface HeroSectionProps {
  totalDepositsUsd?: number | null | undefined;
}

export function HeroSection({ totalDepositsUsd }: HeroSectionProps = {}) {
  const showTotal = typeof totalDepositsUsd === "number" && Number.isFinite(totalDepositsUsd) && totalDepositsUsd > 0;

  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-primary">
          Vaults
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Earn by depositing into curated Morpho vaults.
        </p>
      </div>

      {showTotal && (
        <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:self-auto">
          <span className="text-secondary">Total Deposits</span>
          <span className="font-semibold text-primary tabular-nums">
            {formatCurrency(totalDepositsUsd, 0)}
          </span>
        </div>
      )}
    </header>
  );
}
