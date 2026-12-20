import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { VaultOpportunity } from "../../types";
import { VaultsTable } from "./VaultsTable";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const base = { isLoading: false, isError: false, onRetry: vi.fn(), sortKey: "apy" as const, sortDirection: "desc" as const };

const nullVault = {
  chain_id: 42793,
  vault_address: "0xabc",
  version: "v1.1",
  name: "Null Vault",
  asset: null,
  metrics: {},
  eligible_for_review: true,
} as VaultOpportunity;

describe("VaultsTable", () => {
  it("exposes sortable headers as buttons with aria-sort and calls onSort", () => {
    const onSort = vi.fn();
    render(<VaultsTable {...base} vaults={[]} onSort={onSort} />);
    const apy = screen.getByRole("columnheader", { name: /APY/ });
    expect(apy).toHaveAttribute("aria-sort", "descending");
    fireEvent.click(screen.getByRole("button", { name: /Deposits/ }));
    expect(onSort).toHaveBeenCalledWith("deposits");
  });

  it("shows loading, error with retry, and empty states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<VaultsTable {...base} vaults={[]} onSort={vi.fn()} isLoading />);
    expect(screen.getByText(/Loading vaults/)).toBeInTheDocument();
    rerender(<VaultsTable {...base} vaults={[]} onSort={vi.fn()} isError onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<VaultsTable {...base} vaults={[]} onSort={vi.fn()} emptyMessage="Nothing here" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("renders em-dashes for missing metrics and links the vault name", () => {
    render(<VaultsTable {...base} vaults={[nullVault]} onSort={vi.fn()} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(4);
    expect(screen.getByRole("link", { name: "Null Vault" })).toHaveAttribute("href", "/vaults/42793/0xabc");
    expect(screen.getByText("V1.1")).toBeInTheDocument();
  });

  it("renders explicit V1.1, V2, and Midnight version badges and +N exposure overflow", () => {
    const rows: VaultOpportunity[] = [
      { ...nullVault, vault_address: "0x1", name: "Etherlink Vault", version: "v1.1", exposure: ["mBASIS", "mTBILL", "mMEV", "WETH", "cbBTC", "wstETH"] },
      { ...nullVault, vault_address: "0x2", name: "Base Vault", version: "v2" },
      { ...nullVault, vault_address: "0x3", name: "Fixed Term Pool", version: "midnight" },
    ];
    render(<VaultsTable {...base} vaults={rows} onSort={vi.fn()} />);
    expect(screen.getByText("V1.1")).toBeInTheDocument();
    expect(screen.getByText("V2")).toBeInTheDocument();
    expect(screen.getByText("Midnight")).toBeInTheDocument();
    expect(screen.getByText("+2")).toBeInTheDocument();
  });
});
