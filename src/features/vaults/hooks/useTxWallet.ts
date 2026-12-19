"use client";

import { usePrivy, useWallets, type ConnectedWallet } from "@privy-io/react-auth";
import { createWalletClient, custom, getAddress, type Address } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { getExecutionChain } from "@/lib/chain-config/chains";
import type { TxWalletClient } from "@/lib/vault-actions";

/** Privy reports chains as "eip155:42793". */
export function parseWalletChainId(chainId: string | undefined): number | undefined {
  if (!chainId) return undefined;
  const value = Number(chainId.split(":").pop());
  return Number.isInteger(value) ? value : undefined;
}

function pickWallet(wallets: ConnectedWallet[], preferred: string | undefined): ConnectedWallet | undefined {
  if (preferred) {
    const match = wallets.find((w) => w.address.toLowerCase() === preferred.toLowerCase());
    if (match) return match;
  }
  return wallets[0];
}

/**
 * The connected Privy wallet bound to an explicit target chain (defaults to Tezos X 42793).
 * Never falls back silently to another chain.
 */
export function useTxWallet(targetChainId: number = ETHERLINK_CHAIN_ID) {
  const { ready, authenticated, login, user } = usePrivy();
  const { wallets } = useWallets();
  const wallet = authenticated ? pickWallet(wallets, user?.wallet?.address) : undefined;
  const account: Address | undefined = wallet ? getAddress(wallet.address) : undefined;
  const walletChainId = parseWalletChainId(wallet?.chainId);

  const getWalletClient = async (overrideChainId?: number): Promise<TxWalletClient> => {
    if (!wallet || !account) throw new Error("No wallet connected.");
    const desiredId = overrideChainId ?? targetChainId;
    const chain = getExecutionChain(desiredId);
    if (!chain) throw new Error(`Unsupported target chain ${desiredId}.`);
    const provider = await wallet.getEthereumProvider();
    return createWalletClient({ account, chain, transport: custom(provider) });
  };

  return {
    ready,
    authenticated,
    login,
    account,
    walletChainId,
    targetChainId,
    wrongNetwork: walletChainId !== undefined && walletChainId !== targetChainId,
    /** Throws on failure; callers show the classified error. */
    switchNetwork: async (overrideChainId?: number) => {
      await wallet?.switchChain(overrideChainId ?? targetChainId);
    },
    getWalletClient,
  };
}
