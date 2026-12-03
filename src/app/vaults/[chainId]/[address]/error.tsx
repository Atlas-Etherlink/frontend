"use client";

import React, { useEffect } from "react";

export default function VaultDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Vault detail error:", error);
  }, [error]);

  return (
    <div className="rounded-lg border border-border bg-surface p-6 text-center">
      <p className="font-medium text-primary">Failed to load vault details</p>
      <p className="mt-1 text-sm text-secondary">
        {error.message || "An unexpected error occurred while loading this vault."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 rounded-md bg-brand-black px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover cursor-pointer"
      >
        Retry
      </button>
    </div>
  );
}
