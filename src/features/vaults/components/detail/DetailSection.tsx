import React from "react";

/** Card section on the vault detail page. `id` is the anchor target for the section nav. */
export function DetailSection({
  id,
  title,
  description,
  aside,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-32 rounded-lg border border-border bg-surface p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold tracking-tight text-primary sm:text-lg text-balance">
            {title}
          </h2>
          {description && <p className="mt-1 text-sm text-secondary text-pretty">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Label/value rows. Values are right-aligned with tabular numbers. */
export function FactList({ items }: { items: ReadonlyArray<{ label: string; value: React.ReactNode; hint?: string }> }) {
  return (
    <dl className="divide-y divide-border-subtle text-sm">
      {items.map((item) => (
        <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-2.5">
          <dt className="text-secondary">
            {item.label}
            {item.hint && <span className="block text-xs text-muted">{item.hint}</span>}
          </dt>
          <dd className="min-w-0 text-right font-medium text-primary tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Unavailable({ children = "Unavailable" }: { children?: React.ReactNode }) {
  return <span className="font-normal text-muted">{children}</span>;
}
