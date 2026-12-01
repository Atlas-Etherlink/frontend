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
    expect(screen.getByText(/Loading vault opportunities/)).toBeInTheDocument();
    rerender(<VaultsTable {...base} vaults={[]} onSort={vi.fn()} isError onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<VaultsTable {...base} vaults={[]} onSort={vi.fn()} emptyMessage="Nothing here" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("renders Unavailable for missing metrics and links the vault name", () => {
    render(<VaultsTable {...base} vaults={[nullVault]} onSort={vi.fn()} />);
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThanOrEqual(4);
    expect(screen.getByRole("link", { name: "Null Vault" })).toHaveAttribute("href", "/vaults/42793/0xabc");
    expect(screen.getByText(/Updated Unavailable/)).toBeInTheDocument();
  });
});
