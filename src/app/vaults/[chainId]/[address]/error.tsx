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
    <div className="rounded-3xl border border-border bg-surface p-8 text-center shadow-pill">
      <p className="font-medium text-primary">Failed to load vault details</p>
      <p className="mt-1 text-sm text-secondary">
        {error.message || "An unexpected error occurred while loading this vault."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 rounded-full bg-primary px-5 py-2 font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
      >
        Retry
      </button>
    </div>
  );
}
