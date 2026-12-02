"use client";

import React, { useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { UserNavPill } from "./UserNavPill";

export function NavbarActions() {
  const { ready, authenticated, user, login, logout } = usePrivy();
  const [demoLoggedIn, setDemoLoggedIn] = useState(false);

  const activeAddress =
    user?.wallet?.address || user?.email?.address || "0x75B1693892044810804d";

  const isUserAuthenticated = authenticated || demoLoggedIn;

  const handleLoginClick = () => {
    if (ready) {
      try {
        login();
      } catch (err) {
        console.warn("Privy login fallback triggered:", err);
        setDemoLoggedIn(true);
      }
    } else {
      setDemoLoggedIn(true);
    }
  };

  const handleLogout = () => {
    if (authenticated) {
      logout();
    }
    setDemoLoggedIn(false);
  };

  return (
    <div className="flex items-center gap-3">
      {isUserAuthenticated ? (
        <UserNavPill address={activeAddress} onLogout={handleLogout} />
      ) : (
        <button
          type="button"
          onClick={handleLoginClick}
          className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-brand-black px-3.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
        >
          Log In
        </button>
      )}
    </div>
  );
}
