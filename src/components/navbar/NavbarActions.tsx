"use client";

import React, { useState } from "react";

export function NavbarActions() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      {/* Log In Button */}
      <button
        type="button"
        className="px-5 py-2 rounded-full bg-brand-black text-white hover:bg-brand-black-hover font-medium text-sm transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-black focus:ring-offset-2"
      >
        Log In
      </button>

      {/* Mobile Hamburger Menu Toggle */}
      <button
        type="button"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="md:hidden flex items-center justify-center w-9 h-9 rounded-full bg-surface-muted text-primary hover:bg-surface-hover transition-colors border border-border-subtle"
        aria-label="Toggle mobile menu"
        aria-expanded={mobileMenuOpen}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {mobileMenuOpen ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </>
          ) : (
            <>
              <line x1="4" y1="8" x2="20" y2="8" />
              <line x1="4" y1="16" x2="20" y2="16" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
