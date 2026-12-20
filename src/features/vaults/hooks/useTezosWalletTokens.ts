"use client";

import { useQuery } from "@tanstack/react-query";
import { erc20Abi, type Address } from "viem";
import { TEZOS_X_DEPOSIT_TOKENS, type TezosXDepositToken } from "@/lib/chain-config/chains";
import { getMainnetClient } from "@/lib/chain-config/public-client";

export interface TezosWalletTokenBalance {
  token: TezosXDepositToken;
  balance: bigint;
}

/**
 * Fetches live Tezos X (42793) balances for the supported deposit tokens
 * (`USDC`, `XTZ`, `WXTZ`, `WETH`). Sorts non-zero balances first while preserving
 * canonical order for ties.
 */
export function useTezosWalletTokens(account: Address | undefined | null) {
  return useQuery<TezosWalletTokenBalance[]>({
    queryKey: ["atlas", "tezosx-wallet-tokens", account?.toLowerCase()],
    enabled: Boolean(account),
    staleTime: 15_000,
    queryFn: async () => {
      const client = getMainnetClient();
      const results = await Promise.all(
        TEZOS_X_DEPOSIT_TOKENS.map(async (token): Promise<TezosWalletTokenBalance> => {
          try {
            const balance = token.isNative
              ? await client.getBalance({ address: account! })
              : await client.readContract({
                  address: token.address,
                  abi: erc20Abi,
                  functionName: "balanceOf",
                  args: [account!],
                });
            return { token, balance };
          } catch {
            return { token, balance: 0n };
          }
        }),
      );
      return results.sort((a, b) => {
        const aHas = a.balance > 0n ? 1 : 0;
        const bHas = b.balance > 0n ? 1 : 0;
        return bHas - aHas;
      });
    },
  });
}
