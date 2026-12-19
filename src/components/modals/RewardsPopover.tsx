"use client";

import { usePrivy } from "@privy-io/react-auth";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { getAddress, isAddress } from "viem";
import { fetchAllUserMerklRewards, type UserMerklReward } from "@/lib/rewards";
import { formatTokenAmount } from "@/lib/utils/onchain-format";

interface RewardsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RewardsPopover({ isOpen, onClose }: RewardsPopoverProps) {
  const { authenticated, user } = usePrivy();
  const rawAddr = user?.wallet?.address;
  const validAddr = authenticated && rawAddr && isAddress(rawAddr) ? getAddress(rawAddr) : null;
  const [rewards, setRewards] = useState<UserMerklReward[]>([]);

  useEffect(() => {
    if (!isOpen || !validAddr) return;
    let active = true;
    fetchAllUserMerklRewards(validAddr)
      .then((items) => {
        if (active) setRewards(items);
      })
      .catch(() => {
        if (active) setRewards([]);
      });
    return () => {
      active = false;
    };
  }, [isOpen, validAddr]);

  if (!isOpen) return null;

  const claimable = rewards.filter((r) => r.canClaimOnchain);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute right-0 top-full z-50 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-4 text-primary shadow-popover">
        <h2 className="text-base font-semibold text-primary">Rewards</h2>

        <div className="mt-3 space-y-3 border-t border-border-subtle pt-3">
          {claimable.length === 0 ? (
            <div>
              <h3 className="text-sm font-medium text-primary">No claimable rewards</h3>
              <p className="mt-1 text-xs leading-relaxed text-secondary">
                Merkl v4 rewards across Tezos X, Base, and Ethereum appear here when accrued.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {claimable.map((r) => (
                <li key={`${r.chainId}:${r.tokenAddress}`} className="flex items-center justify-between">
                  <span className="font-medium text-primary">
                    {r.tokenSymbol} <span className="text-secondary">({r.chainName})</span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatTokenAmount(r.claimableAmount, r.tokenDecimals, r.tokenSymbol, { compact: false })}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/portfolio"
            onClick={onClose}
            className="block w-full rounded-md bg-brand-black py-2 text-center text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover"
          >
            {claimable.length > 0 ? "Review & Claim in Portfolio" : "Open Rewards in Portfolio"}
          </Link>
        </div>
      </div>
    </>
  );
}
