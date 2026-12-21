import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import { DOC_SECTIONS } from "@/features/docs/docs-content";

export const metadata: Metadata = {
  title: "Documentation — Atlas",
  description:
    "Product documentation for Atlas: custody, supported Morpho vaults, multi-token swaps, cross-chain deposits, key metrics, and beta risks.",
};

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-secondary">
        <Link href="/" className="transition-colors hover:text-primary">
          Vaults
        </Link>
        <span className="mx-2 text-muted">/</span>
        <span className="font-medium text-primary">Documentation</span>
      </nav>

      <header className="mb-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
            Documentation
          </h1>
          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Beta
          </span>
        </div>
        <p className="text-sm text-secondary">
          How Atlas works, supported Morpho vaults on Tezos X and external chains, fee transparency, and beta risks.
        </p>

        <nav aria-label="Documentation sections" className="flex flex-wrap gap-2 pt-2">
          {DOC_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-primary"
            >
              {section.title}
            </a>
          ))}
        </nav>
      </header>

      <div className="space-y-8">
        {DOC_SECTIONS.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`docs-${section.id}`}
            className="scroll-mt-20 space-y-3"
          >
            <h2
              id={`docs-${section.id}`}
              className="text-lg font-semibold tracking-tight text-primary"
            >
              {section.title}
            </h2>
            <div className="divide-y divide-border-subtle rounded-xl border border-border bg-surface">
              {section.items.map((item) => (
                <article key={item.heading} className="space-y-2 p-5">
                  <h3 className="text-sm font-semibold text-primary">{item.heading}</h3>
                  {item.body.map((paragraph) => (
                    <p key={paragraph} className="text-sm leading-relaxed text-secondary">
                      {paragraph}
                    </p>
                  ))}
                </article>
              ))}
            </div>
          </section>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5 text-sm">
          <p className="text-secondary">
            Looking for quick answers? Check the{" "}
            <Link href="/faq" className="font-semibold text-primary underline underline-offset-2 hover:text-accent">
              FAQ
            </Link>{" "}
            or upstream{" "}
            <a
              href="https://docs.morpho.org"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-2 hover:text-accent"
            >
              Morpho docs ↗
            </a>
            .
          </p>
          <Link
            href="/"
            className="inline-flex h-9 items-center rounded-lg bg-brand-black px-3.5 text-xs font-medium text-white transition-colors hover:bg-brand-black-hover"
          >
            Explore Vaults
          </Link>
        </div>
      </div>
    </div>
  );
}
