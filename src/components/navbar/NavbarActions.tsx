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
          onClick={handleLoginClick}
          className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white shadow-pill hover:opacity-90 transition-all focus:outline-hidden focus:ring-2 focus:ring-accent focus:ring-offset-2"
        >
          Log In
        </button>
      )}
    </div>
  );
}
