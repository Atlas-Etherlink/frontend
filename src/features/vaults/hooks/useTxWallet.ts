"use client";

import { usePrivy, useWallets, type ConnectedWallet } from "@privy-io/react-auth";
import { createWalletClient, custom, getAddress, toHex, type Address, type Chain } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { getExecutionChain } from "@/lib/chain-config/chains";
import type { TxWalletClient } from "@/lib/vault-actions";

interface Eip1193ProviderLike {
  request: (args: { method: string; params?: readonly unknown[] | object }) => Promise<unknown>;
}

/** Privy reports chains as "eip155:42793". */
export function parseWalletChainId(chainId: string | undefined): number | undefined {
  if (!chainId) return undefined;
  const value = Number(chainId.split(":").pop());
  return Number.isInteger(value) ? value : undefined;
}

function parseHexChainId(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isInteger(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = raw.startsWith("0x") ? Number.parseInt(raw, 16) : Number(raw);
    return Number.isInteger(parsed) ? parsed : undefined;
  }
  return undefined;
}

function isUnrecognizedChainError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; cause?: { code?: unknown }; message?: unknown };
  if (record.code === 4902 || record.cause?.code === 4902) return true;
  if (typeof record.message === "string") {
    return /unrecognized chain|unknown chain|4902|wallet_addEthereumChain/i.test(record.message);
  }
  return false;
}

function pickWallet(wallets: ConnectedWallet[], preferred: string | undefined): ConnectedWallet | undefined {
  if (preferred) {
    const match = wallets.find((w) => w.address.toLowerCase() === preferred.toLowerCase());
    if (match) return match;
  }
  return wallets[0];
}

/**
 * Checks the live EIP-1193 `eth_chainId` and automatically switches (adding the chain if MetaMask
 * returns error `4902`). Waits briefly for the provider to settle so callers never hit stale chain IDs.
 */
export async function ensureProviderOnChain(
  provider: Eip1193ProviderLike,
  switchChainFn: (chainId: number) => Promise<void>,
  chain: Chain,
  options?: { pollIntervalMs?: number; maxPolls?: number },
): Promise<void> {
  const pollIntervalMs = options?.pollIntervalMs ?? 150;
  const maxPolls = options?.maxPolls ?? 10;

  const liveBefore = parseHexChainId(await provider.request({ method: "eth_chainId" }));
  if (liveBefore === chain.id) return;

  try {
    await switchChainFn(chain.id);
  } catch (err) {
    if (!isUnrecognizedChainError(err)) throw err;
    const explorerUrl = chain.blockExplorers?.default?.url;
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: toHex(chain.id),
          chainName: chain.name,
          nativeCurrency: chain.nativeCurrency,
          rpcUrls: chain.rpcUrls.default.http,
          ...(explorerUrl ? { blockExplorerUrls: [explorerUrl] } : {}),
        },
      ],
    });
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: toHex(chain.id) }],
    });
  }

  for (let attempt = 0; attempt < maxPolls; attempt++) {
    const liveAfter = parseHexChainId(await provider.request({ method: "eth_chainId" }));
    if (liveAfter === chain.id) return;
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
}

/**
 * The connected Privy wallet bound to an explicit target chain (defaults to Tezos X 42793).
 * Automatically switches the wallet to the required chain before signing; never silently falls back
 * to executing on another chain.
 */
export function useTxWallet(targetChainId: number = ETHERLINK_CHAIN_ID) {
  const { ready, authenticated, login, user } = usePrivy();
  const { wallets } = useWallets();
  const wallet = authenticated ? pickWallet(wallets, user?.wallet?.address) : undefined;
  const account: Address | undefined = wallet ? getAddress(wallet.address) : undefined;
  const walletChainId = parseWalletChainId(wallet?.chainId);

  const switchNetwork = async (overrideChainId?: number): Promise<void> => {
    if (!wallet) return;
    const desiredId = overrideChainId ?? targetChainId;
    const chain = getExecutionChain(desiredId);
    if (!chain) throw new Error(`Unsupported target chain ${desiredId}.`);
    const provider = (await wallet.getEthereumProvider()) as Eip1193ProviderLike;
    await ensureProviderOnChain(provider, (id) => wallet.switchChain(id), chain);
  };

  const getWalletClient = async (overrideChainId?: number): Promise<TxWalletClient> => {
    if (!wallet || !account) throw new Error("No wallet connected.");
    const desiredId = overrideChainId ?? targetChainId;
    const chain = getExecutionChain(desiredId);
    if (!chain) throw new Error(`Unsupported target chain ${desiredId}.`);
    const provider = await wallet.getEthereumProvider();
    await ensureProviderOnChain(
      provider as Eip1193ProviderLike,
      (id) => wallet.switchChain(id),
      chain,
    );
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
    /** Switches the connected wallet (adding the chain if missing). */
    switchNetwork,
    getWalletClient,
  };
}
