import React from "react";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";
import { NavbarActions } from "./NavbarActions";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left side: Logo + NavLinks pill */}
        <div className="flex items-center gap-6">
          <Logo />
          <div className="hidden md:flex">
            <NavLinks />
          </div>
        </div>

        {/* Right side: Log In button */}
        <div className="flex items-center">
          <NavbarActions />
        </div>
      </div>
    </header>
  );
}
