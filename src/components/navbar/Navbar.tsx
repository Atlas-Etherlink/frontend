import React from "react";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";
import { NavbarActions } from "./NavbarActions";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-surface">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 sm:gap-6">
          <Logo />
          <NavLinks />
        </div>

        <div className="flex items-center">
          <NavbarActions />
        </div>
      </div>
    </header>
  );
}
