"use client";

import React, { useState } from "react";
import { resolveMorphoCdnLogoSrc, resolveTokenLogoSrc } from "@/lib/utils/tokens";

interface TokenIconProps {
  symbol: string;
  vaultName?: string | null | undefined;
  className?: string | undefined;
  alt?: string | undefined;
}

export function TokenIcon({
  symbol,
  vaultName,
  className = "h-6 w-6",
  alt,
}: TokenIconProps) {
  const [stage, setStage] = useState<"local" | "cdn" | "fallback">("local");
  const localSrc = resolveTokenLogoSrc(symbol, vaultName);
  const cdnSrc = resolveMorphoCdnLogoSrc(symbol);

  if (stage === "fallback") {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 border border-blue-200 text-[10px] ${className}`}
        aria-hidden="true"
      >
        {symbol.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={stage === "local" ? localSrc : cdnSrc}
      alt={alt ?? symbol}
      onError={() => setStage((prev) => (prev === "local" ? "cdn" : "fallback"))}
      className={`shrink-0 object-contain rounded-full ${className}`}
    />
  );
}
