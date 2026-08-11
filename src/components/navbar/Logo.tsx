import Link from "next/link";
import React from "react";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 text-primary hover:opacity-90 transition-opacity"
      aria-label="Atlas Homepage"
    >
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-brand-black text-white">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v18" />
          <path d="M4.5 9.5 12 3l7.5 6.5" />
          <path d="M7 16l5 5 5-5" />
        </svg>
      </div>
      <span className="text-xl font-bold tracking-tight text-primary">
        Atlas
      </span>
    </Link>
  );
}
