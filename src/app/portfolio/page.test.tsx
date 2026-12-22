import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { networkStore } from "@/store/network";
import { disconnectTezosAccount, tezosAccountStore } from "@/store/tezos-account";
import PortfolioPage from "./page";

const walletState = vi.hoisted(() => ({
  ready: true,
  authenticated: false,
  account: undefined as `0x${string}` | undefined,
  login: vi.fn(),
  wrongNetwork: false,
  switchNetwork: vi.fn(),
  getWalletClient: vi.fn(),
}));

const vaultsState = vi.hoisted(() => ({
  envelope: {
    schema: "atlas.vaults.v1",
    policy_notice: "Approval is not a recommendation.",
    items: [
      {
        chain_id: 42793,
        vault_address: "0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af",
        version: "v1.1",
        name: "MEV Capital USDC",
        asset: { symbol: "USDC", address: "0x796ea11fa2dd751ed01b53c372ffdb4aaa8f00f9", decimals: 6 },
        metrics: {},
        eligible_for_review: false,
        risk_tier: "elevated",
        risk_warnings: ["timelock_zero"],
        feature_flags: ["display", "deposit", "withdraw"],
        depositable_from_tezos_x: true,
      },
    ],
  },
}));

const crossChainState = vi.hoisted(() => ({
  envelope: {
    schema: "atlas.opportunities.v1",
    policy_notice: "",
    items: [] as unknown[],
  },
}));

const withdrawCtxMock = vi.hoisted(() => vi.fn());
const v2WithdrawCtxMock = vi.hoisted(() => vi.fn());

vi.mock("@/features/vaults/hooks/useTxWallet", () => ({
  useTxWallet: () => walletState,
}));

vi.mock("@/features/vaults/hooks/useTezosWalletTokens", () => ({
  useTezosWalletTokens: () => ({ data: undefined }),
}));

vi.mock("@/features/vaults/api/get-vaults", () => ({
  getVaultOpportunities: vi.fn(async () => vaultsState.envelope),
  getCrossChainOpportunities: vi.fn(async () => crossChainState.envelope),
}));

vi.mock("@/lib/vault-actions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/vault-actions")>();
  return {
    ...actual,
    readWithdrawContext: withdrawCtxMock,
  };
});

vi.mock("@/lib/protocol-adapters", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/protocol-adapters")>();
  return {
    ...actual,
    morphoV2Adapter: {
      ...actual.morphoV2Adapter,
      readWithdrawContext: v2WithdrawCtxMock,
    },
  };
});

function renderPortfolio() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StoreProvider>
        <PortfolioPage />
      </StoreProvider>
    </QueryClientProvider>,
  );
}

describe("Portfolio Page", () => {
  beforeEach(() => {
    networkStore.setState({ networkId: "mainnet" });
    disconnectTezosAccount();
    walletState.ready = true;
    walletState.authenticated = false;
    walletState.account = undefined;
    walletState.login = vi.fn();
    crossChainState.envelope.items = [];
    withdrawCtxMock.mockReset();
    v2WithdrawCtxMock.mockReset();
  });

  afterEach(() => {
    disconnectTezosAccount();
    cleanup();
  });

  it("asks signed-out users to connect a wallet and never invents $0.00 totals", () => {
    renderPortfolio();
    expect(screen.getByRole("heading", { level: 1, name: "Portfolio" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Connect a wallet to view positions" })).toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    expect(walletState.login).toHaveBeenCalled();
  });

  it("renders non-zero on-chain positions and marks unpriced USD totals unavailable", async () => {
    walletState.authenticated = true;
    walletState.account = "0x00000000000000000000000000000000000000Aa";
    withdrawCtxMock.mockResolvedValue({
      asset: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
      assetDecimals: 6,
      assetSymbol: "USDC",
      shareDecimals: 18,
      shareBalance: 500_000_000_000_000_000_000n,
      positionAssets: 502_500_000n,
      maxWithdraw: 250_000_000n,
      maxRedeem: 248_000_000_000_000_000_000n,
      blockNumber: 59_397_015n,
    });

    renderPortfolio();
    expect(await screen.findByRole("link", { name: "MEV Capital USDC" })).toHaveAttribute(
      "href",
      "/vaults/42793/0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af",
    );
    expect(screen.getByText("502.5 USDC")).toBeInTheDocument();
    expect(screen.getByText("250 USDC")).toBeInTheDocument();
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
  });

  it("filters multi-chain V1.1 and V2 positions by network", async () => {
    walletState.authenticated = true;
    walletState.account = "0x00000000000000000000000000000000000000Aa";
    crossChainState.envelope.items = [
      {
        chain_id: 8453,
        vault_address: "0xcc4e96a59599a121014cb3351eaac44020aced29",
        version: "v2",
        name: "Re7 Venice ecosystem USDC",
        asset: { symbol: "USDC", address: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", decimals: 6 },
        metrics: { net_apy: 0.1, tvl_usd: 1_000_000, total_assets_tokens: 1_000_000 },
        eligible_for_review: true,
        depositable_from_tezos_x: false,
      },
    ];
    withdrawCtxMock.mockResolvedValue({
      asset: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
      assetDecimals: 6,
      assetSymbol: "USDC",
      shareDecimals: 18,
      shareBalance: 0n,
      positionAssets: 0n,
      maxWithdraw: 0n,
      maxRedeem: 0n,
      blockNumber: 1n,
    });
    v2WithdrawCtxMock.mockResolvedValue({
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      assetDecimals: 6,
      assetSymbol: "USDC",
      shareDecimals: 18,
      shareBalance: 100n,
      positionAssets: 1_000_000_000n, // 1,000 USDC
      maxWithdraw: 1_000_000_000n,
      maxRedeem: 100n,
      blockNumber: 1n,
    });

    renderPortfolio();
    expect(await screen.findByRole("link", { name: "Re7 Venice ecosystem USDC" })).toBeInTheDocument();
    expect(screen.getByText("$1,000.00")).toBeInTheDocument();
    expect(screen.getByText("+$100.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tezos X" }));
    expect(screen.getByText("No positions on this network.")).toBeInTheDocument();
  });

  it("shows the empty state when the connected wallet has zero shares", async () => {
    walletState.authenticated = true;
    walletState.account = "0x00000000000000000000000000000000000000Aa";
    withdrawCtxMock.mockResolvedValue({
      asset: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
      assetDecimals: 6,
      assetSymbol: "USDC",
      shareDecimals: 18,
      shareBalance: 0n,
      positionAssets: 0n,
      maxWithdraw: 0n,
      maxRedeem: 0n,
      blockNumber: 59_397_015n,
    });

    renderPortfolio();
    expect(
      await screen.findByRole("heading", { level: 2, name: "No active positions across Tezos X, Base, or Ethereum." }),
    ).toBeInTheDocument();
  });

  it("tracks a linked Tezos tz1 account via its resolved EVM alias", async () => {
    const evmAlias = "0x1111111111111111111111111111111111111111" as const;
    tezosAccountStore.setState({
      tezosAddress: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
      evmAlias,
      networkId: "mainnet",
      status: "connected",
      error: null,
    });
    withdrawCtxMock.mockResolvedValue({
      asset: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
      assetDecimals: 6,
      assetSymbol: "USDC",
      shareDecimals: 18,
      shareBalance: 250_000_000_000_000_000_000n,
      positionAssets: 250_000_000n,
      maxWithdraw: 250_000_000n,
      maxRedeem: 250_000_000_000_000_000_000n,
      blockNumber: 59_397_015n,
    });

    renderPortfolio();
    expect(await screen.findByText("Tezos tz1 (NAC Alias)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage tz1" })).toBeInTheDocument();
    expect(screen.getByText("Read-only preview")).toBeInTheDocument();
    expect((await screen.findAllByText("250 USDC")).length).toBeGreaterThanOrEqual(2);
    expect(withdrawCtxMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ account: evmAlias }),
    );
  });
});
