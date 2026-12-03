import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { networkStore } from "@/store/network";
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

const withdrawCtxMock = vi.hoisted(() => vi.fn());

vi.mock("@/features/vaults/hooks/useTxWallet", () => ({
  useTxWallet: () => walletState,
}));

vi.mock("@/features/vaults/api/get-vaults", () => ({
  getVaultOpportunities: vi.fn(async () => vaultsState.envelope),
  getCrossChainOpportunities: vi.fn(),
}));

vi.mock("@/lib/vault-actions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/vault-actions")>();
  return {
    ...actual,
    readWithdrawContext: withdrawCtxMock,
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
    walletState.ready = true;
    walletState.authenticated = false;
    walletState.account = undefined;
    walletState.login = vi.fn();
    withdrawCtxMock.mockReset();
  });

  afterEach(cleanup);

  it("asks signed-out users to connect a wallet and never invents $0.00 totals", () => {
    renderPortfolio();
    expect(screen.getByRole("heading", { level: 1, name: "Portfolio" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Connect a wallet to view positions" })).toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    expect(walletState.login).toHaveBeenCalled();
  });

  it("renders non-zero on-chain positions and marks USD totals unavailable", async () => {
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
      await screen.findByRole("heading", { level: 2, name: "No active positions in approved Tezos X vaults." }),
    ).toBeInTheDocument();
  });
});
