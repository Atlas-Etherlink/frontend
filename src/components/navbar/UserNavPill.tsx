"use client";

import React, { useState } from "react";
import Image from "next/image";
import { LinkedWalletsPopover } from "./LinkedWalletsPopover";
import { MyAccountModal } from "@/components/modals/MyAccountModal";
import { RewardsPopover } from "@/components/modals/RewardsPopover";
import { TezosWalletModal } from "@/components/modals/TezosWalletModal";

interface UserNavPillProps {
  address?: string;
  onLogout?: (() => void) | undefined;
}

export function UserNavPill({ address = "0x75B1...804d", onLogout }: UserNavPillProps) {
  const [isLinkedWalletsOpen, setIsLinkedWalletsOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isRewardsOpen, setIsRewardsOpen] = useState(false);
  const [isTezosModalOpen, setIsTezosModalOpen] = useState(false);
  const [showNotificationToast, setShowNotificationToast] = useState(false);

  const shortenedAddress = address
    ? address.startsWith("0x") && address.length > 10
      ? `${address.slice(0, 6)}...${address.slice(-4)}`
      : address
    : "0x75B1...804d";

  const handleNotificationClick = () => {
    setShowNotificationToast((prev) => !prev);
    if (!showNotificationToast) {
      setTimeout(() => setShowNotificationToast(false), 3000);
    }
  };

  return (
    <div className="relative inline-block">
      <div className="relative inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-1">
        <button
          type="button"
          onClick={() => {
            setIsLinkedWalletsOpen((prev) => !prev);
            setIsRewardsOpen(false);
          }}
          className="flex items-center gap-2 rounded-md px-2 py-1 text-primary transition-colors duration-150 hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        >
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-muted">
            <Image
              src="/tokens/etherlink.svg"
              alt="Avatar"
              width={12}
              height={12}
              className="rounded-full"
            />
          </div>
          <span className="font-mono text-xs font-medium text-primary">
            {shortenedAddress}
          </span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`text-secondary ${isLinkedWalletsOpen ? "rotate-180" : ""}`}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        <div className="mx-0.5 h-4 w-px bg-border" />

        <button
          type="button"
          onClick={() => {
            setIsAccountOpen(true);
            setIsLinkedWalletsOpen(false);
            setIsRewardsOpen(false);
          }}
          title="My Account"
          aria-label="My Account"
          className="flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </button>

        <button
          type="button"
          onClick={handleNotificationClick}
          title="Notifications"
          aria-label="Notifications"
          className="relative flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsRewardsOpen((prev) => !prev);
            setIsLinkedWalletsOpen(false);
          }}
          title="Rewards"
          aria-label="Rewards"
          className="flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 12 20 22 4 22 4 12" />
            <rect x="2" y="7" width="20" height="5" />
            <line x1="12" y1="22" x2="12" y2="7" />
            <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
            <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
          </svg>
        </button>

        {showNotificationToast && (
          <div className="absolute right-0 top-10 z-50 whitespace-nowrap rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-primary shadow-popover">
            No new notifications
          </div>
        )}

        <LinkedWalletsPopover
          isOpen={isLinkedWalletsOpen}
          onClose={() => setIsLinkedWalletsOpen(false)}
          address={address}
          onLogout={onLogout}
          onOpenTezosModal={() => setIsTezosModalOpen(true)}
        />

        <RewardsPopover
          isOpen={isRewardsOpen}
          onClose={() => setIsRewardsOpen(false)}
        />
      </div>

      <MyAccountModal
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        address={address}
        onLogout={onLogout}
      />

      <TezosWalletModal
        isOpen={isTezosModalOpen}
        onClose={() => setIsTezosModalOpen(false)}
      />
    </div>
  );
}
