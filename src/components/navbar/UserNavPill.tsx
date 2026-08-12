"use client";

import React, { useState } from "react";
import Image from "next/image";
import { LinkedWalletsPopover } from "./LinkedWalletsPopover";
import { MyAccountModal } from "@/components/modals/MyAccountModal";
import { RewardsPopover } from "@/components/modals/RewardsPopover";

interface UserNavPillProps {
  address?: string;
  onLogout?: (() => void) | undefined;
}

export function UserNavPill({ address = "0x75B1...804d", onLogout }: UserNavPillProps) {
  const [isLinkedWalletsOpen, setIsLinkedWalletsOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isRewardsOpen, setIsRewardsOpen] = useState(false);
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
      {/* Connected Control Pill */}
      <div className="relative inline-flex items-center gap-2 rounded-full border border-border/80 bg-white/90 px-3 py-1.5 shadow-pill backdrop-blur-xs">
        {/* Avatar & Address Dropdown Button (Triggers LinkedWalletsPopover) */}
        <button
          onClick={() => {
            setIsLinkedWalletsOpen((prev) => !prev);
            setIsRewardsOpen(false);
          }}
          className="flex items-center gap-2 rounded-full hover:bg-canvas px-1.5 py-0.5 transition-colors text-primary"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5EDE3] shadow-2xs">
            <Image
              src="/tokens/etherlink.svg"
              alt="Avatar"
              width={14}
              height={14}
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
            className={`text-secondary opacity-70 transition-transform ${
              isLinkedWalletsOpen ? "rotate-180" : ""
            }`}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {/* Separator Dot / Line */}
        <div className="h-4 w-px bg-border-subtle mx-0.5" />

        {/* Account Person Icon Button (Triggers MyAccountModal Right Drawer) */}
        <button
          onClick={() => {
            setIsAccountOpen(true);
            setIsLinkedWalletsOpen(false);
            setIsRewardsOpen(false);
          }}
          title="My Account"
          className="flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-canvas hover:text-primary transition-colors"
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
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </button>

        {/* Notifications Icon Button */}
        <button
          onClick={handleNotificationClick}
          title="Notifications"
          className="relative flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-canvas hover:text-primary transition-colors"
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
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </button>

        {/* Rewards Gift Icon Button (Triggers RewardsPopover) */}
        <button
          onClick={() => {
            setIsRewardsOpen((prev) => !prev);
            setIsLinkedWalletsOpen(false);
          }}
          title="Rewards"
          className="flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-canvas hover:text-primary transition-colors"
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
          >
            <polyline points="20 12 20 22 4 22 4 12" />
            <rect x="2" y="7" width="20" height="5" />
            <line x1="12" y1="22" x2="12" y2="7" />
            <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
            <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
          </svg>
        </button>

        {/* Hamburger Menu Icon */}
        <button
          title="Menu"
          className="flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-canvas hover:text-primary transition-colors"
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
          >
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Notification Toast */}
        {showNotificationToast && (
          <div className="absolute top-12 right-0 z-50 rounded-xl bg-primary px-3 py-1.5 text-xs text-white shadow-lg animate-in fade-in duration-150 whitespace-nowrap">
            No new notifications
          </div>
        )}

        {/* Linked Wallets Popover (Anchored under address button) */}
        <LinkedWalletsPopover
          isOpen={isLinkedWalletsOpen}
          onClose={() => setIsLinkedWalletsOpen(false)}
          address={address}
          onLogout={onLogout}
        />

        {/* Rewards Popover (Anchored top-right under gift icon) */}
        <RewardsPopover
          isOpen={isRewardsOpen}
          onClose={() => setIsRewardsOpen(false)}
        />
      </div>

      {/* My Account Modal (Right Slide-Over Drawer) */}
      <MyAccountModal
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        address={address}
        onLogout={onLogout}
      />
    </div>
  );
}
