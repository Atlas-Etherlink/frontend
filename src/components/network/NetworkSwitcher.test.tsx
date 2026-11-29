import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NETWORK_STORAGE_KEY, NetworkProvider } from "@/components/providers/NetworkProvider";
import { HomeVaults } from "./HomeVaults";
import { NetworkSwitcher } from "./NetworkSwitcher";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NetworkProvider>
        <NetworkSwitcher />
        <HomeVaults />
      </NetworkProvider>
    </QueryClientProvider>
  );
}

describe("NetworkSwitcher", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => cleanup());

  it("defaults to Mainnet", () => {
    renderApp();
    expect(screen.getByRole("button", { name: "Mainnet" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText(/no approved vaults/i)).toBeNull();
  });

  it("switches to Shadownet, shows the no-vaults panel, and persists the choice", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Shadownet" }));
    expect(screen.getByRole("button", { name: "Shadownet" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Shadownet \(testnet\): no approved vaults/)).toBeTruthy();
    expect(screen.getByText("127823")).toBeTruthy();
    expect(window.localStorage.getItem(NETWORK_STORAGE_KEY)).toBe("shadownet");
  });

  it("switches to Previewnet and states that no Atlas contracts are deployed", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Previewnet" }));
    expect(screen.getByText("128064")).toBeTruthy();
    expect(screen.getByText(/No Atlas contracts are deployed/)).toBeTruthy();
  });

  it("ignores an invalid stored value and falls back to Mainnet", () => {
    window.localStorage.setItem(NETWORK_STORAGE_KEY, "not-a-network");
    renderApp();
    expect(screen.getByRole("button", { name: "Mainnet" }).getAttribute("aria-pressed")).toBe("true");
  });
});
