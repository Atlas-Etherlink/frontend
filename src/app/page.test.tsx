import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import React from "react";
import Home from "./page";

vi.mock("@privy-io/react-auth", () => ({
  usePrivy: () => ({
    ready: true,
    authenticated: false,
    user: null,
    login: vi.fn(),
    logout: vi.fn(),
  }),
  PrivyProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/features/markets/vaults", () => ({
  getVaultOpportunities: vi.fn().mockResolvedValue({
    schema: "atlas.vaults.v1",
    items: [{
      chain_id: 8453,
      vault_address: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      version: "v2",
      name: "USDC Prime Vault",
      symbol: "mpUSDC",
      asset: { symbol: "USDC", address: "0xbb", decimals: 6 },
      metrics: { native_apy: 0.051, tvl_usd: 2_000_000, liquidity_usd: 300_000 },
      fetched_at: "2026-08-13T00:00:00Z",
      eligible_for_review: true,
    }],
    policy_notice: "Manual review only.",
  }),
}));

describe("Home Page", () => {
  it("renders read-only vault opportunities from the API", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={queryClient}><Home /></QueryClientProvider>);
    expect(await screen.findByRole("heading", { name: /vaults/i })).toBeInTheDocument();
    expect(await screen.findByText("USDC Prime Vault")).toBeInTheDocument();
    expect(screen.getByText("5.1%")).toBeInTheDocument();
  });
});
