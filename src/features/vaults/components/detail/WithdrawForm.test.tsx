import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WithdrawContext } from "@/lib/vault-actions";
import { VaultActionRail } from "./VaultActionRail";
import { WithdrawFormView, type WithdrawFlow } from "./WithdrawForm";

vi.mock("./DepositForm", () => ({ DepositForm: () => <p>deposit form</p> }));
vi.mock("./WithdrawForm", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./WithdrawForm")>()),
  WithdrawForm: () => <p>withdraw form</p>,
}));

const HASH = `0x${"d".repeat(64)}` as `0x${string}`;
const ctx: WithdrawContext = {
  asset: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
  assetDecimals: 6,
  assetSymbol: "USDC",
  shareDecimals: 18,
  shareBalance: 596_884_255_184_943_016_491n,
  positionAssets: 600_000_000n,
  maxWithdraw: 600_000_000n,
  maxRedeem: 596_884_254_660_682_391_438n,
  blockNumber: 1n,
};

function flow(overrides: Partial<WithdrawFlow> = {}): WithdrawFlow {
  return {
    enabled: true,
    ready: true,
    authenticated: true,
    login: vi.fn(),
    account: "0x00000000000000000000000000000000000000Aa",
    wrongNetwork: false,
    switchNetwork: vi.fn(async () => {}),
    context: { isPending: false, isError: false, data: ctx, error: null, refetch: vi.fn() },
    input: "",
    setInput: vi.fn(),
    parsed: { ok: false, reason: "empty" },
    plan: null,
    preview: { data: undefined },
    status: { kind: "idle" },
    submit: vi.fn(async () => {}),
    ...overrides,
  } as unknown as WithdrawFlow;
}

describe("WithdrawFormView", () => {
  afterEach(cleanup);

  it("asks to connect a wallet when signed out", () => {
    render(<WithdrawFormView flow={flow({ authenticated: false, account: undefined })} chainId={42793} />);
    expect(screen.getByRole("button", { name: "Connect wallet to withdraw" })).toBeTruthy();
  });

  it("offers a network switch on the wrong network", () => {
    render(<WithdrawFormView flow={flow({ wrongNetwork: true })} chainId={42793} />);
    expect(screen.getByRole("button", { name: "Switch to Tezos X mainnet" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Withdraw/ })).toBeNull();
  });

  it("says so when there is no position", () => {
    const empty = { ...ctx, shareBalance: 0n, positionAssets: 0n, maxWithdraw: 0n, maxRedeem: 0n };
    render(
      <WithdrawFormView
        flow={flow({ context: { isPending: false, isError: false, data: empty, error: null, refetch: vi.fn() } as never })}
        chainId={42793}
      />,
    );
    expect(screen.getByText("You have no position in this vault.")).toBeTruthy();
  });

  it("shows the position and fills Max with the exact withdrawable amount", () => {
    const f = flow();
    render(<WithdrawFormView flow={f} chainId={42793} />);
    expect(screen.getAllByText("600 USDC")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Max" }));
    expect(f.setInput).toHaveBeenCalledWith("600");
  });

  it("explains limited liquidity and caps Max at what can be withdrawn now", () => {
    const tight = { ...ctx, maxWithdraw: 250_000_000n };
    const f = flow({ context: { isPending: false, isError: false, data: tight, error: null, refetch: vi.fn() } as never });
    render(<WithdrawFormView flow={f} chainId={42793} />);
    expect(screen.getByText(/only part of your position can be withdrawn right now/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Max" }));
    expect(f.setInput).toHaveBeenCalledWith("250");
  });

  it("labels a full exit and previews the payout", () => {
    render(
      <WithdrawFormView
        flow={flow({
          input: "600",
          parsed: { ok: true, value: 600_000_000n },
          plan: { ok: true, full: true, call: { fn: "redeem", shares: ctx.shareBalance } },
          preview: { data: 600_000_000n } as WithdrawFlow["preview"],
        })}
        chainId={42793}
      />,
    );
    expect(screen.getByText("Full exit: all your shares are redeemed for about 600 USDC.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Withdraw everything" })).toBeEnabled();
  });

  it("explains an amount above the liquidity limit and disables the button", () => {
    const tight = { ...ctx, maxWithdraw: 250_000_000n };
    render(
      <WithdrawFormView
        flow={flow({
          context: { isPending: false, isError: false, data: tight, error: null, refetch: vi.fn() } as never,
          input: "300",
          parsed: { ok: true, value: 300_000_000n },
          plan: { ok: false, issue: "exceeds-liquidity" },
        })}
        chainId={42793}
      />,
    );
    expect(screen.getByText("Only 250 USDC can be withdrawn right now.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Withdraw" })).toBeDisabled();
  });

  it("shows progress, then a confirmed full exit with the explorer link", () => {
    const { rerender } = render(
      <WithdrawFormView
        flow={flow({ status: { kind: "running", progress: { step: "redeem", phase: "signing" } } })}
        chainId={42793}
      />,
    );
    expect(screen.getByRole("button", { name: "Confirm the withdrawal in your wallet…" })).toBeDisabled();
    rerender(<WithdrawFormView flow={flow({ status: { kind: "success", hash: HASH, full: true } })} chainId={42793} />);
    expect(screen.getByText(/Your position is closed/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "View transaction" })).toHaveAttribute("href", `https://explorer.etherlink.com/tx/${HASH}`);
  });
});

describe("VaultActionRail actions", () => {
  afterEach(cleanup);
  // Mirrors the backend: depositable_from_tezos_x is true exactly when the deposit flag is set.
  const vault = (flags: ("display" | "deposit" | "withdraw")[], chainId = 42793) =>
    ({
      chain_id: chainId,
      vault_address: "0x7a78bB51D513b8c63e2BB9bd3F1c223B613a10aF",
      version: "v1.1",
      metrics: {},
      eligible_for_review: true,
      depositable_from_tezos_x: flags.includes("deposit"),
      risk_tier: "elevated",
      risk_warnings: [],
      feature_flags: flags,
    }) as never;

  it("shows the closed panel when the registry enables neither action", () => {
    render(<VaultActionRail vault={vault(["display"])} />);
    expect(screen.getByText("Closed")).toBeTruthy();
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("switches between deposit and withdraw tabs when both are enabled", () => {
    render(<VaultActionRail vault={vault(["display", "deposit", "withdraw"])} />);
    expect(screen.getByRole("tab", { name: "Deposit" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("deposit form")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Withdraw" }));
    expect(screen.getByRole("tab", { name: "Withdraw" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("withdraw form")).toBeTruthy();
  });

  it("still allows withdrawals when deposits are closed", () => {
    render(<VaultActionRail vault={vault(["display", "withdraw"])} />);
    expect(screen.getByRole("heading", { name: "Withdraw" })).toBeTruthy();
    expect(screen.getByText(/closed new deposits/)).toBeTruthy();
    expect(screen.getByText("withdraw form")).toBeTruthy();
  });

  it("never shows a withdraw form for a vault on another chain", () => {
    render(<VaultActionRail vault={vault(["display", "withdraw"], 8453)} />);
    expect(screen.getByText("Closed")).toBeTruthy();
    expect(screen.queryByText("withdraw form")).toBeNull();
  });
});
