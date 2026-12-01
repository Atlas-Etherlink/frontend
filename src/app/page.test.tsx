import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import React from "react";
import Home from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  useParams: () => ({}),
}));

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

const { approvedEnvelope, opportunitiesEnvelope } = vi.hoisted(() => ({
  approvedEnvelope: {
    schema: "atlas.vaults.v1",
    items: [
      {
        chain_id: 42793,
        vault_address: "0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af",
        version: "v1.1",
        name: "MEV Capital USDC",
        asset: { symbol: "USDC", address: "0x796ea11fa2dd751ed01b53c372ffdb4aaa8f00f9", decimals: 6 },
        curator: { name: "MEV Capital" },
        metrics: { native_apy: null, net_apy: null, tvl_usd: null, liquidity_usd: null },
        eligible_for_review: false,
        risk_tier: "elevated",
        risk_warnings: ["timelock_zero"],
        feature_flags: ["display"],
        depositable_from_tezos_x: false,
      },
    ],
    policy_notice: "Approval is not a deposit recommendation.",
  },
  opportunitiesEnvelope: {
    schema: "atlas.opportunities.v1",
    items: [
      {
        chain_id: 8453,
        vault_address: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        version: "v2",
        name: "USDC Prime Vault",
        symbol: "mpUSDC",
        asset: { symbol: "USDC", address: "0xbb", decimals: 6 },
        metrics: { native_apy: 0.051, tvl_usd: 2_000_000, liquidity_usd: 300_000 },
        fetched_at: "2026-08-13T00:00:00Z",
        eligible_for_review: true,
        depositable_from_tezos_x: false,
      },
    ],
    policy_notice: "Not approval.",
  },
}));

vi.mock("@/features/vaults/api/get-vaults", () => ({
  getVaultOpportunities: vi.fn().mockResolvedValue(approvedEnvelope),
  getCrossChainOpportunities: vi.fn().mockResolvedValue(opportunitiesEnvelope),
}));

function renderHome() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <Home />
    </QueryClientProvider>
  );
}

describe("Home Page", () => {
  it("lists approved Tezos X vaults with risk tier and unavailable metrics", async () => {
    renderHome();
    const approved = screen.getByRole("region", { name: "Vaults" });
    expect(await within(approved).findByText("MEV Capital USDC")).toBeInTheDocument();
    expect(within(approved).getByText("Elevated risk")).toBeInTheDocument();
    // Null metrics are never rendered as $0.00.
    expect(within(approved).queryByText("$0.00")).not.toBeInTheDocument();
    expect(within(approved).getAllByText("Unavailable").length).toBeGreaterThanOrEqual(3);
    // No cross-chain row leaks into the approved list.
    expect(within(approved).queryByText("USDC Prime Vault")).not.toBeInTheDocument();
  });

  it("shows cross-chain rows separately as read-only and not depositable", async () => {
    renderHome();
    const crossChain = screen.getByRole("region", { name: "Other chains (read-only)" });
    expect(await within(crossChain).findByText("USDC Prime Vault")).toBeInTheDocument();
    expect(within(crossChain).getByText("5.1%")).toBeInTheDocument();
    expect(within(crossChain).getByText(/Not depositable from Tezos X/)).toBeInTheDocument();
    expect(within(crossChain).getByText("Not reviewed")).toBeInTheDocument();
    expect(within(crossChain).queryByRole("button", { name: /^deposit\b/i })).not.toBeInTheDocument();
  });
});
