"use client";

import React, { useEffect, useId, useRef, useState } from "react";

export interface SelectOption<V extends string> {
  value: V;
  label: string;
  /** Optional leading visual (dot, token icon). Decorative: give it aria-hidden. */
  icon?: React.ReactNode;
  /** Optional muted text on the right, e.g. a count. */
  hint?: string;
}

interface SelectProps<V extends string> {
  /** Accessible name. Also shown as a prefix when `showLabel` is set. */
  label: string;
  value: V;
  options: ReadonlyArray<SelectOption<V>>;
  onChange: (value: V) => void;
  showLabel?: boolean;
  className?: string;
  /** Menu alignment relative to the trigger. */
  align?: "start" | "end";
}

/**
 * Select-only combobox (WAI-ARIA APG pattern). DOM focus stays on the trigger;
 * `aria-activedescendant` points at the highlighted option.
 * Keys: Enter/Space/Arrow open, Arrow/Home/End move, Enter/Space select,
 * Escape closes, Tab selects and moves on, letters jump by type-ahead.
 */
export function Select<V extends string>({
  label,
  value,
  options,
  onChange,
  showLabel = false,
  className = "",
  align = "start",
}: SelectProps<V>) {
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keep the highlighted option visible in a scrolled list.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(activeIndex))}`)?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex]);

  const openMenu = (index = selectedIndex) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const commit = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) openMenu();
        else setActiveIndex((i) => Math.min(last, i + 1));
        return;
      case "ArrowUp":
        event.preventDefault();
        if (!open) openMenu();
        else setActiveIndex((i) => Math.max(0, i - 1));
        return;
      case "Home":
        if (open) {
          event.preventDefault();
          setActiveIndex(0);
        }
        return;
      case "End":
        if (open) {
          event.preventDefault();
          setActiveIndex(last);
        }
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        if (open) commit(activeIndex);
        else openMenu();
        return;
      case "Escape":
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        return;
      case "Tab":
        if (open) commit(activeIndex);
        return;
      default:
        if (event.key.length === 1 && /\S/.test(event.key)) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = now - t.at > 600 ? event.key.toLowerCase() : t.text + event.key.toLowerCase();
          t.at = now;
          const match = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text));
          if (match >= 0) {
            if (!open) openMenu(match);
            else setActiveIndex(match);
          }
        }
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`inline-flex h-10 items-center gap-2 rounded-full border bg-surface-muted pl-3.5 pr-3 text-sm text-primary transition-[border-color,background-color,box-shadow] duration-150 hover:border-accent/60 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
          open ? "border-accent bg-surface ring-2 ring-accent-light" : "border-border"
        }`}
      >
        {showLabel && <span className="text-secondary">{label}:</span>}
        {selected?.icon}
        <span className="font-medium whitespace-nowrap">{selected?.label}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`h-4 w-4 text-secondary transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!open}
        className={`absolute top-full z-30 mt-2 max-h-72 min-w-full overflow-auto overscroll-contain rounded-2xl border border-border bg-surface p-1.5 shadow-xl ${
          align === "end" ? "right-0" : "left-0"
        }`}
      >
        {options.map((option, index) => {
          const isSelected = index === selectedIndex;
          const isActive = open && index === activeIndex;
          return (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={isSelected}
              // Pointer users pick with a click; keyboard users never focus options (activedescendant).
              onPointerMove={() => setActiveIndex(index)}
              onClick={() => commit(index)}
              className={`flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm ${
                isActive ? "bg-surface-muted text-primary" : "text-secondary"
              } ${isSelected ? "font-semibold text-primary" : ""}`}
            >
              {option.icon}
              <span className="flex-1">{option.label}</span>
              {option.hint && <span className="text-xs tabular-nums text-muted">{option.hint}</span>}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className={`h-4 w-4 ${isSelected ? "text-accent" : "invisible"}`}
              >
                <path d="m5 12 5 5L20 7" />
              </svg>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
