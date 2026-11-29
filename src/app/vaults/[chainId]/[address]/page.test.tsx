import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import VaultDetailPage from "./page";

const params = vi.hoisted(() => ({
  current: { chainId: "42793", address: "0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af" },
}));

vi.mock("next/navigation", () => ({
  useParams: () => params.current,
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

const { mockEnvelope } = vi.hoisted(() => ({
  mockEnvelope: {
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
        risk_warnings: ["timelock_zero", "rwa_collateral"],
        feature_flags: ["display"],
        depositable_from_tezos_x: false,
        review: {
          status: "approved",
          reviewer: "HuyDo",
          reviewed_at: "2026-11-29",
          rationale_path: "docs/vault-reviews/2026-11-29-etherlink-v1-1-initial.md",
        },
        verification: {
          status: "verified",
          block_number: 59122441,
          block_hash: "0xab",
          checked_at: "2026-11-29T01:20:00Z",
        },
      },
    ],
    policy_notice: "Approval is not a deposit recommendation.",
  },
}));

vi.mock("@/features/vaults/api/get-vaults", () => ({
  getVaultOpportunities: vi.fn().mockResolvedValue(mockEnvelope),
  getCrossChainOpportunities: vi.fn(),
}));

vi.mock("@/features/vaults", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/vaults")>();
  return {
    ...actual,
    getVaultOpportunities: vi.fn().mockResolvedValue(mockEnvelope),
  };
});

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <VaultDetailPage />
    </QueryClientProvider>
  );
}

describe("Vault Detail Page", () => {
  beforeEach(() => {
    params.current = { chainId: "42793", address: "0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af" };
  });

  it("renders the approved vault with factual header and no invented data", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { level: 1, name: "MEV Capital USDC" })).toBeInTheDocument();
    expect(screen.getByText(/Morpho Vault V1.1 \(MetaMorpho\) on Tezos X/)).toBeInTheDocument();
    expect(screen.queryByText(/blue-chip/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Rewards Active/i)).not.toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThanOrEqual(3);
  });

  it("discloses risk tier, every warning, review and verification before any transaction UI", async () => {
    renderPage();
    const riskHeading = await screen.findByRole("heading", { name: "Risk" });
    expect(riskHeading).toBeInTheDocument();
    expect(screen.getAllByText("Elevated risk").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Owner can change markets and caps instantly (no timelock)")).toBeInTheDocument();
    expect(
      screen.getByText("Lends against tokenized real-world assets with oracle and redemption risk")
    ).toBeInTheDocument();
    expect(screen.getByText("Approved 2026-11-29")).toBeInTheDocument();
    expect(screen.getByText("Verified at block 59,122,441")).toBeInTheDocument();
    expect(screen.getByText("Not enabled yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /deposit/i })).not.toBeInTheDocument();
  });

  it("shows not-found instead of placeholder data for unknown addresses", async () => {
    params.current = { chainId: "42793", address: "0x0000000000000000000000000000000000000bad" };
    renderPage();
    expect(await screen.findByRole("heading", { name: "Vault not found" })).toBeInTheDocument();
    expect(screen.queryByText(/Steakhouse/)).not.toBeInTheDocument();
  });
});
