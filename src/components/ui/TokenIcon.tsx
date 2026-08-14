"use client";

import React, { useState } from "react";
import { resolveTokenLogoSrc } from "@/lib/utils/tokens";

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
  const [error, setError] = useState(false);
  const logoSrc = resolveTokenLogoSrc(symbol, vaultName);

  if (error) {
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
      src={logoSrc}
      alt={alt ?? symbol}
      onError={() => setError(true)}
      className={`shrink-0 object-contain rounded-full shadow-2xs ${className}`}
    />
  );
}
