import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import React from "react";
import VaultDetailPage from "./page";

vi.mock("next/navigation", () => ({
  useParams: () => ({
    chainId: "8453",
    address: "0xbeef0000000000000000000000000000000073c9",
  }),
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

const { mockEnvelope } = vi.hoisted(() => ({
  mockEnvelope: {
    schema: "atlas.vaults.v1",
    items: [
      {
        chain_id: 8453,
        vault_address: "0xbeef0000000000000000000000000000000073c9",
        version: "v2",
        name: "Steakhouse Prime USDC",
        symbol: "spUSDC",
        asset: { symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
        metrics: {
          tvl_usd: 597820000,
          liquidity_usd: 204180000,
          native_apy: 0.0385,
          net_apy: 0.0412,
          rewards_apr: 0.0027,
          has_rewards: true,
        },
        curator: { name: "Steakhouse Financial", image: "/curators/steakhouse.svg" },
        chain_network: "Base",
        exposure: ["USDC", "cbBTC", "WETH", "cbETH"],
        fetched_at: "2026-08-14T00:00:00Z",
        eligible_for_review: true,
      },
    ],
    policy_notice: "Manual review only.",
  },
}));

vi.mock("@/features/vaults/api/get-vaults", () => ({
  getVaultOpportunities: vi.fn().mockResolvedValue(mockEnvelope),
}));

vi.mock("@/features/vaults", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/vaults")>();
  return {
    ...actual,
    getVaultOpportunities: vi.fn().mockResolvedValue(mockEnvelope),
  };
});

describe("Vault Detail Page", () => {
  it("renders the vault detail header with metrics and badges", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <VaultDetailPage />
      </QueryClientProvider>
    );

    expect(await screen.findByRole("heading", { name: "$Steakhouse Prime USDC" })).toBeInTheDocument();
    expect(screen.getByText("V2")).toBeInTheDocument();
    expect(screen.getByText("Steakhouse Financial")).toBeInTheDocument();
    expect(screen.getByText("Total Deposits")).toBeInTheDocument();
    expect(screen.getByText("Liquidity")).toBeInTheDocument();
    expect(screen.getByText("Exposure")).toBeInTheDocument();
    expect(screen.getByText("Net APY")).toBeInTheDocument();
    expect(screen.getByText("$597.82M")).toBeInTheDocument();
    expect(screen.getByText("4.12%")).toBeInTheDocument();
  });
});