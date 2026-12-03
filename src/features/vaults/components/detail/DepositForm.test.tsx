import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DepositContext } from "@/lib/vault-actions";
import { DepositFormView, type DepositFlow } from "./DepositForm";

const HASH = `0x${"c".repeat(64)}`;
const ctx: DepositContext = {
  asset: "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9",
  assetDecimals: 6,
  assetSymbol: "USDC",
  shareDecimals: 18,
  assetBalance: 2_500_000_000n,
  allowance: 0n,
  maxDeposit: 10n ** 30n,
  shareBalance: 0n,
  positionAssets: 0n,
  blockNumber: 1n,
};

function flow(overrides: Partial<DepositFlow> = {}): DepositFlow {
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
    acknowledged: true,
    acknowledge: vi.fn(),
    status: { kind: "idle" },
    submit: vi.fn(async () => {}),
    ...overrides,
  } as unknown as DepositFlow;
}

const withAmount = (o: Partial<DepositFlow> = {}) =>
  flow({
    input: "100",
    parsed: { ok: true, value: 100_000_000n },
    plan: { ok: true, needsApproval: true },
    preview: { data: 99_000_000_000_000_000_000n } as DepositFlow["preview"],
    ...o,
  });

describe("DepositFormView", () => {
  afterEach(cleanup);

  it("asks to connect a wallet when signed out", () => {
    const f = flow({ authenticated: false, account: undefined });
    render(<DepositFormView flow={f} chainId={42793} />);
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet to deposit" }));
    expect(f.login).toHaveBeenCalled();
  });

  it("offers a network switch and no deposit control on the wrong network", () => {
    const f = flow({ wrongNetwork: true });
    render(<DepositFormView flow={f} chainId={42793} />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to Tezos X mainnet" }));
    expect(f.switchNetwork).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Deposit/ })).toBeNull();
  });

  it("blocks deposits when the registry asset doesn't match the chain", () => {
    const error = Object.assign(new Error("mismatch"), { name: "AssetMismatchError" });
    render(
      <DepositFormView
        flow={flow({ context: { isPending: false, isError: true, data: undefined, error, refetch: vi.fn() } as never })}
        chainId={42793}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/Transactions are blocked for safety/);
  });

  it("shows the balance and fills Max with the exact balance", () => {
    const f = flow();
    render(<DepositFormView flow={f} chainId={42793} />);
    expect(screen.getByText("Wallet: 2,500 USDC")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Max" }));
    expect(f.setInput).toHaveBeenCalledWith("2500");
  });

  it("explains the two-step exact approval and previews shares", () => {
    render(<DepositFormView flow={withAmount()} chainId={42793} />);
    expect(screen.getByText("Two transactions: approve exactly 100 USDC, then deposit.")).toBeTruthy();
    expect(screen.getByText("99 shares")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Approve and deposit" })).toBeEnabled();
  });

  it("requires the first-deposit acknowledgement before the button enables", () => {
    const f = withAmount({ acknowledged: false });
    render(<DepositFormView flow={f} chainId={42793} />);
    expect(screen.getByRole("button", { name: "Approve and deposit" })).toBeDisabled();
    fireEvent.click(screen.getByLabelText("I understand these risks."));
    expect(f.acknowledge).toHaveBeenCalled();
  });

  it("shows an amount above the balance as a problem and disables the button", () => {
    render(
      <DepositFormView
        flow={withAmount({ plan: { ok: false, issue: "exceeds-balance" } })}
        chainId={42793}
      />,
    );
    expect(screen.getByText("You have 2,500 USDC.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Deposit" })).toBeDisabled();
  });

  it("shows wallet progress and the pending transaction link while running", () => {
    render(
      <DepositFormView
        flow={withAmount({ status: { kind: "running", progress: { step: "deposit", phase: "pending", hash: HASH as `0x${string}` } } })}
        chainId={42793}
      />,
    );
    expect(screen.getByRole("button", { name: "Depositing…" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "View transaction" })).toHaveAttribute(
      "href",
      `https://explorer.etherlink.com/tx/${HASH}`,
    );
  });

  it("reports success only from a success status, with the explorer link", () => {
    render(
      <DepositFormView
        flow={flow({ status: { kind: "success", hash: HASH as `0x${string}`, amount: 100_000_000n } })}
        chainId={42793}
      />,
    );
    expect(screen.getByText(/Deposit confirmed: 100 USDC/)).toBeTruthy();
  });

  it("shows a classified error", () => {
    render(
      <DepositFormView
        flow={flow({ status: { kind: "error", error: { kind: "rejected", message: "You rejected the request in your wallet. Nothing was sent." } } })}
        chainId={42793}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("You rejected the request");
  });
});
