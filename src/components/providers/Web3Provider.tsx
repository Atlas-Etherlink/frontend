"use client";

import React, { useState } from "react";
import { PrivyProvider } from "@privy-io/react-auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { baseMainnet, ethereumMainnet } from "@/lib/chain-config/chains";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
import { etherlinkShadownet, tezosXPreviewnet } from "@/lib/chain-config/networks";

interface Web3ProviderProps {
  children: React.ReactNode;
}

export function Web3Provider({ children }: Web3ProviderProps) {
  const [queryClient] = useState(() => new QueryClient());
  const privyAppId =
    process.env.NEXT_PUBLIC_PRIVY_APP_ID || "clp00000000000000000000000";

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        defaultChain: etherlinkMainnet,
        supportedChains: [etherlinkMainnet, baseMainnet, ethereumMainnet, tezosXPreviewnet, etherlinkShadownet],
        appearance: {
          theme: "light",
          accentColor: "#0052FF",
          logo: "/tokens/etherlink.svg",
          showWalletLoginFirst: true,
        },
        loginMethods: ["wallet", "email", "google"],
      }}
    >
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </PrivyProvider>
  );
}
