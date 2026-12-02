import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import { FAQ_SECTIONS } from "@/features/faq/faq-content";

export const metadata: Metadata = {
  title: "FAQ — Atlas",
  description: "How Atlas works: custody, yield, fees, risk, withdrawals, and supported networks.",
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-secondary">
        <Link href="/" className="transition-colors hover:text-primary">
          Vaults
        </Link>
        <span className="mx-2 text-muted">/</span>
        <span className="font-medium text-primary">FAQ</span>
      </nav>

      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
          Frequently asked questions
        </h1>
        <p className="mt-2 text-sm text-secondary">
          How Atlas works, what it costs, and what can go wrong.
        </p>
      </header>

      <div className="flex flex-col gap-8">
        {FAQ_SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={`faq-${section.id}`}>
            <h2 id={`faq-${section.id}`} className="mb-3 text-base font-semibold tracking-tight text-primary sm:text-lg">
              {section.title}
            </h2>
            <div className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
              {section.items.map((item) => (
                <details key={item.id} id={item.id} className="group px-5 py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4 shrink-0 text-secondary group-open:rotate-180"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.06l3.71-3.83a.75.75 0 1 1 1.08 1.04l-4.25 4.39a.75.75 0 0 1-1.08 0L5.21 8.27a.75.75 0 0 1 .02-1.06Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </summary>
                  <div className="flex flex-col gap-3 pb-5 text-sm leading-relaxed text-secondary">
                    {item.answer.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
