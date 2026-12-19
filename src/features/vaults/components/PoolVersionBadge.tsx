import React from "react";
import type { VaultVersion } from "../types";

const VERSION_STYLES: Record<VaultVersion, { label: string; className: string; title: string }> = {
  v1: {
    label: "V1.1",
    className: "border-border bg-surface-muted text-secondary",
    title: "Morpho Vault V1 (MetaMorpho)",
  },
  "v1.1": {
    label: "V1.1",
    className: "border-border bg-surface-muted text-secondary",
    title: "Morpho Vault V1.1 (MetaMorpho)",
  },
  v2: {
    label: "V2",
    className: "border-blue-200 bg-accent-light text-accent",
    title: "Morpho Vault V2",
  },
  midnight: {
    label: "Midnight",
    className: "border-indigo-200 bg-indigo-50 text-indigo-700",
    title: "Morpho Midnight fixed-rate pool",
  },
};

export function PoolVersionBadge({ version }: { version: VaultVersion }) {
  const style = VERSION_STYLES[version];
  return (
    <span
      title={style.title}
      className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold leading-none ${style.className}`}
    >
      {style.label}
    </span>
  );
}
