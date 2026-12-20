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
        metrics: { native_apy: 0.0028, net_apy: 0.0024, tvl_usd: null, liquidity_usd: null, total_assets_tokens: 3_016_314, liquidity_tokens: 300_777 },
        eligible_for_review: false,
        risk_tier: "elevated",
        risk_warnings: ["timelock_zero"],
        feature_flags: ["display", "deposit", "withdraw"],
        depositable_from_tezos_x: true,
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
        metrics: { native_apy: 0.051, net_apy: 0.051, tvl_usd: 2_000_000, liquidity_usd: 300_000 },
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
    </QueryClientProvider>,
  );
}

describe("Home Page", () => {
  it("renders a single unified Morpho-style table sorted from highest APY to lowest", async () => {
    renderHome();
    const region = screen.getByRole("region", { name: "Vaults" });
    expect(await within(region).findByText("MEV Capital USDC")).toBeInTheDocument();
    expect(await within(region).findByText("USDC Prime Vault")).toBeInTheDocument();
    expect(within(region).queryByText("$0.00")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Other chains (read-only)" })).not.toBeInTheDocument();
    expect(screen.getByText(/Total Deposits/)).toBeInTheDocument();

    const rows = within(region).getAllByRole("row").slice(1); // skip header row
    expect(rows[0]).toHaveTextContent("USDC Prime Vault");
    expect(rows[1]).toHaveTextContent("MEV Capital USDC");
  });
});
