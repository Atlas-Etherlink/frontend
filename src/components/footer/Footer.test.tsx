import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeVaults } from "@/components/network/HomeVaults";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { resetAppStatus } from "@/store/app";
import { NETWORK_STORAGE_KEY, networkStore } from "@/store/network";
import { Footer } from "./Footer";

function rpcResponse(ageSeconds: number) {
  const timestamp = Math.floor(Date.now() / 1000) - ageSeconds;
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { timestamp: `0x${timestamp.toString(16)}` } }));
}

/** Fresh block from any RPC, and a healthy Atlas API unless a test overrides it. */
function stubFetch(opts: { blockAgeSeconds?: number; apiOk?: boolean } = {}) {
  const { blockAgeSeconds = 1, apiOk = true } = opts;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.startsWith("/api/vaults")) {
      return apiOk
        ? new Response(JSON.stringify({ schema: "atlas.vaults.v1", items: [], policy_notice: "" }))
        : new Response("down", { status: 503 });
    }
    if (url.startsWith("/api/")) {
      return new Response(JSON.stringify({ schema: "atlas.opportunities.v1", items: [], policy_notice: "" }));
    }
    return rpcResponse(blockAgeSeconds);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StoreProvider>
        <HomeVaults />
        <Footer />
      </StoreProvider>
    </QueryClientProvider>,
  );
}

const networkButton = () => screen.getByRole("button", { name: /Change network/ });

describe("Footer network menu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    networkStore.setState({ networkId: "mainnet" });
    resetAppStatus();
    stubFetch();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("defaults to Mainnet", () => {
    renderApp();
    expect(networkButton()).toHaveAccessibleName(/Network: Mainnet/);
    expect(screen.queryByText(/no approved vaults/i)).toBeNull();
  });

  it("switches to Shadownet from the menu, shows the no-vaults panel, and persists the choice", () => {
    renderApp();
    fireEvent.click(networkButton());
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Shadownet/ }));
    expect(networkButton()).toHaveAccessibleName(/Network: Shadownet/);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByText(/Shadownet \(testnet\): no approved vaults/)).toBeTruthy();
    expect(screen.getByText("127823")).toBeTruthy();
    expect(window.localStorage.getItem(NETWORK_STORAGE_KEY)).toBe("shadownet");
  });

  it("switches to Previewnet and states that no Atlas contracts are deployed", () => {
    renderApp();
    fireEvent.click(networkButton());
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Previewnet/ }));
    expect(screen.getByText("128064")).toBeTruthy();
    expect(screen.getByText(/No Atlas contracts are deployed/)).toBeTruthy();
  });

  it("marks the active network and closes on Escape", () => {
    renderApp();
    fireEvent.click(networkButton());
    expect(screen.getByRole("menuitemradio", { name: /Mainnet/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: /Shadownet/ })).toHaveAttribute("aria-checked", "false");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("applies a stored network after mount", async () => {
    window.localStorage.setItem(NETWORK_STORAGE_KEY, "previewnet");
    renderApp();
    await waitFor(() => expect(networkButton()).toHaveAccessibleName(/Network: Previewnet/));
  });

  it("ignores an invalid stored value and falls back to Mainnet", () => {
    window.localStorage.setItem(NETWORK_STORAGE_KEY, "not-a-network");
    renderApp();
    expect(networkButton()).toHaveAccessibleName(/Network: Mainnet/);
  });
});

describe("Footer resources", () => {
  beforeEach(() => {
    window.localStorage.clear();
    networkStore.setState({ networkId: "mainnet" });
    resetAppStatus();
    stubFetch();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("links to the FAQ page in the same tab", () => {
    renderApp();
    const resources = screen.getByRole("navigation", { name: "Resources" });
    const faq = within(resources).getByRole("link", { name: "FAQ" });
    expect(faq).toHaveAttribute("href", "/faq");
    expect(faq).not.toHaveAttribute("target");
  });
});

describe("Footer system status", () => {
  beforeEach(() => {
    window.localStorage.clear();
    networkStore.setState({ networkId: "mainnet" });
    resetAppStatus();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("reports Stable when the RPC block is fresh and the API responds", async () => {
    stubFetch();
    renderApp();
    await waitFor(() => expect(screen.getByTestId("status-label")).toHaveTextContent("Stable"));
  });

  it("reports delayed when the latest block is older than a minute", async () => {
    stubFetch({ blockAgeSeconds: 600 });
    renderApp();
    await waitFor(() => expect(screen.getByTestId("status-label")).toHaveTextContent("Systems delayed"));
  });

  it("reports everything delayed when both the RPC and the API fail", async () => {
    stubFetch({ blockAgeSeconds: 600, apiOk: false });
    renderApp();
    await waitFor(() => expect(screen.getByTestId("status-label")).toHaveTextContent("Everything delayed"));
  });

  it("does not check the Atlas API on a network without approved vaults", async () => {
    const fetchMock = stubFetch();
    networkStore.setState({ networkId: "shadownet" });
    window.localStorage.setItem(NETWORK_STORAGE_KEY, "shadownet");
    renderApp();
    await waitFor(() => expect(screen.getByTestId("status-label")).toHaveTextContent("Stable"));
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => url.startsWith("/api/vaults?limit=1"))).toBe(false);
    expect(urls.some((url) => url.includes("shadownet"))).toBe(true);
  });
});
