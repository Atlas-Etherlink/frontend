"use client";

import { usePrivy, useWallets, type ConnectedWallet } from "@privy-io/react-auth";
import { createWalletClient, custom, getAddress, type Address } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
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

/** The connected Privy wallet as a Tezos X mainnet signer. Shared by deposit and withdraw. */
export function useTxWallet() {
  const { ready, authenticated, login, user } = usePrivy();
  const { wallets } = useWallets();
  const wallet = authenticated ? pickWallet(wallets, user?.wallet?.address) : undefined;
  const account: Address | undefined = wallet ? getAddress(wallet.address) : undefined;
  const walletChainId = parseWalletChainId(wallet?.chainId);

  const getWalletClient = async (): Promise<TxWalletClient> => {
    if (!wallet || !account) throw new Error("No wallet connected.");
    const provider = await wallet.getEthereumProvider();
    return createWalletClient({ account, chain: etherlinkMainnet, transport: custom(provider) });
  };

  return {
    ready,
    authenticated,
    login,
    account,
    wrongNetwork: walletChainId !== undefined && walletChainId !== ETHERLINK_CHAIN_ID,
    /** Throws on failure; callers show the classified error. */
    switchNetwork: async () => {
      await wallet?.switchChain(ETHERLINK_CHAIN_ID);
    },
    getWalletClient,
  };
}
