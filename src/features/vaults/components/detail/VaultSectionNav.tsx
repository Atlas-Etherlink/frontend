"use client";

import React, { useEffect, useState } from "react";

export const VAULT_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "strategy", label: "Strategy" },
  { id: "allocations", label: "Allocations" },
  { id: "risk", label: "Risk" },
  { id: "rewards", label: "Rewards" },
  { id: "activity", label: "Activity" },
] as const;

/** Sticky in-page navigation. Highlights the section currently in view. */
export function VaultSectionNav() {
  const [active, setActive] = useState<string>(VAULT_SECTIONS[0].id);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    VAULT_SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Vault sections" className="sticky top-16 z-20 -mx-1 overflow-x-auto px-1 py-2">
      <ul className="inline-flex items-center gap-1 rounded-full border border-border bg-surface/90 p-1 shadow-pill backdrop-blur">
        {VAULT_SECTIONS.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setActive(id)}
              className={`block whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active === id ? "bg-brand-black text-white" : "text-secondary hover:text-primary"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
