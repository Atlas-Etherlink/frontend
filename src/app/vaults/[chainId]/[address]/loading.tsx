import React from "react";

export default function VaultDetailLoading() {
  return (
    <div className="py-16 text-center text-secondary">
      <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mb-3" />
      <p className="font-medium text-primary">Loading vault details…</p>
    </div>
  );
}
