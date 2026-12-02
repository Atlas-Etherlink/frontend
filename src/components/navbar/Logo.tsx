import Link from "next/link";
import React from "react";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 text-primary transition-opacity duration-150 hover:opacity-85"
      aria-label="Atlas Homepage"
    >
      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-black text-white">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v18" />
          <path d="M4.5 9.5 12 3l7.5 6.5" />
          <path d="M7 16l5 5 5-5" />
        </svg>
      </div>
      <span className="text-base font-semibold tracking-tight text-primary">
        Atlas
      </span>
    </Link>
  );
}
