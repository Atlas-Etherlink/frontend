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

// On-chain fixture modelled on a live mainnet read of this vault (block 59,292,664).
const onchain = vi.hoisted(() => {
  const zero = "0x0000000000000000000000000000000000000000";
  const market = (id: string, symbol: string | null, vaultAssets: bigint, withdrawable: bigint, util: bigint, cap: bigint) => ({
    id,
    loanToken: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
    collateral: symbol ? { address: "0x2247B5A46BB79421a314aB0f0b67fFd11dd37Ee4", symbol, decimals: 18 } : null,
    oracle: symbol ? "0x459f50fA71F5f21CBf4Af7F1D749F543D94F5297" : null,
    irm: zero,
    lltvWad: symbol ? 915_000_000_000_000_000n : 0n,
    vaultAssets,
    marketSupply: vaultAssets,
    marketBorrow: vaultAssets - withdrawable,
    marketLiquidity: withdrawable,
    utilizationWad: util,
    withdrawableNow: withdrawable,
    cap,
    enabled: true,
    removableAt: 0n,
    pendingCap: null,
    inSupplyQueue: symbol !== null,
    isIdle: symbol === null,
  });
  return {
    state: {
      blockNumber: 59_292_664n,
      vault: "0x7A78bb51d513B8C63E2Bb9bd3F1c223b613a10aF",
      morpho: "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e",
      asset: { address: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9", symbol: "USDC", decimals: 6 },
      shareSymbol: "MCUSDC",
      totalAssets: 3_015_866_431_048n,
      liquidAssets: 300_657_139_098n,
      owner: "0xfA0C6E08e27f7d57172C163705357Dc56DaCd7E0",
      curator: null,
      guardian: null,
      feeRecipient: "0xfA0C6E08e27f7d57172C163705357Dc56DaCd7E0",
      feeWad: 150_000_000_000_000_000n,
      timelockSeconds: 0n,
      pendingTimelock: null,
      pendingGuardian: null,
      markets: [
        market("0x01", "mBASIS", 2_712_286_289_461n, 270_396_290_781n, 900_306_876_957_802_673n, 10_000_000_000_000n),
        market("0x02", "mMEV", 127_310_561n, 113_856_234n, 105_681_161_002_179_850n, 0n),
        market("0x03", null, 0n, 0n, 0n, 10n ** 24n),
      ],
    },
    mode: { current: "ok" as "ok" | "error" },
  };
});

vi.mock("@/features/vaults/hooks/useVaultOnchain", () => ({
  supportsOnchainDetail: () => true,
  useVaultOnchain: () =>
    onchain.mode.current === "ok"
      ? { data: onchain.state, isLoading: false, isError: false, error: null, refetch: vi.fn() }
      : { data: undefined, isLoading: false, isError: true, error: new Error("rpc down"), refetch: vi.fn() },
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
    onchain.mode.current = "ok";
  });

  it("renders the approved vault with factual header and no invented data", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { level: 1, name: "MEV Capital USDC" })).toBeInTheDocument();
    expect(screen.getByText("V1.1")).toBeInTheDocument();
    expect(screen.getByText("Etherlink")).toBeInTheDocument();
    expect(screen.queryByText(/blue-chip/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Rewards Active/i)).not.toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    // APY is not reported for this vault, so it stays unavailable rather than zero.
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThanOrEqual(1);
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
    expect(screen.getByText("Block 59,122,441")).toBeInTheDocument();
    expect(screen.getByText("Not enabled yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /deposit/i })).not.toBeInTheDocument();
    // The rail summarizes risk before the (closed) deposit card.
    const rail = screen.getByRole("complementary", { name: "Deposit and withdraw" });
    expect(rail.textContent!.indexOf("risk warnings")).toBeLessThan(rail.textContent!.indexOf("Closed"));
  });

  it("shows on-chain size, liquidity, allocations, roles, and timelock", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Allocations" });
    // Testing Library normalizes the non-breaking space in amounts to a regular space.
    expect(screen.getAllByText("3.02M USDC").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("300.66K USDC").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("15%")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: /mBASIS/ })).toBeInTheDocument();
    expect(screen.getByText("90%")).toBeInTheDocument();
    expect(screen.getByText("0 (closed to new deposits)")).toBeInTheDocument();
    expect(screen.getByText("Not set (owner acts directly)")).toBeInTheDocument();
    expect(screen.getByText("Not set (no veto)")).toBeInTheDocument();
    expect(screen.getAllByText("None (changes apply instantly)").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/None at block 59,292,664/)).toBeInTheDocument();
  });

  it("says on-chain data is unavailable instead of estimating when the RPC fails", async () => {
    onchain.mode.current = "error";
    renderPage();
    await screen.findByRole("heading", { name: "Allocations" });
    expect(screen.getAllByText("On-chain data is unavailable right now.").length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/^[\d.]+[KMB]? USDC$/)).not.toBeInTheDocument();
  });

  it("shows not-found instead of placeholder data for unknown addresses", async () => {
    params.current = { chainId: "42793", address: "0x0000000000000000000000000000000000000bad" };
    renderPage();
    expect(await screen.findByRole("heading", { name: "Vault not found" })).toBeInTheDocument();
    expect(screen.queryByText(/Steakhouse/)).not.toBeInTheDocument();
  });
});
