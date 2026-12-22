import { describe, expect, it, vi } from "vitest";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
import { ensureProviderOnChain } from "./useTxWallet";

describe("ensureProviderOnChain", () => {
  it("does nothing when live eth_chainId already matches target chain", async () => {
    const request = vi.fn(async ({ method }: { method: string }) => {
      if (method === "eth_chainId") return "0xa729"; // 42793
      throw new Error(`unexpected ${method}`);
    });
    const switchChain = vi.fn(async () => {});

    await ensureProviderOnChain({ request }, switchChain, etherlinkMainnet, { pollIntervalMs: 1, maxPolls: 2 });
    expect(switchChain).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("automatically switches when live eth_chainId is another network", async () => {
    let currentHex = "0x1";
    const request = vi.fn(async ({ method }: { method: string }) => {
      if (method === "eth_chainId") return currentHex;
      throw new Error(`unexpected ${method}`);
    });
    const switchChain = vi.fn(async () => {
      currentHex = "0xa729";
    });

    await ensureProviderOnChain({ request }, switchChain, etherlinkMainnet, { pollIntervalMs: 1, maxPolls: 3 });
    expect(switchChain).toHaveBeenCalledWith(42793);
  });

  it("adds and switches the chain when switchChain returns EIP-1193 error 4902", async () => {
    let currentHex = "0x1";
    const request = vi.fn(async ({ method }: { method: string }) => {
      if (method === "eth_chainId") return currentHex;
      if (method === "wallet_addEthereumChain") return null;
      if (method === "wallet_switchEthereumChain") {
        currentHex = "0xa729";
        return null;
      }
      throw new Error(`unexpected ${method}`);
    });
    const switchChain = vi.fn(async () => {
      throw Object.assign(new Error("Unrecognized chain ID"), { code: 4902 });
    });

    await ensureProviderOnChain({ request }, switchChain, etherlinkMainnet, { pollIntervalMs: 1, maxPolls: 3 });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: "wallet_addEthereumChain" }),
    );
    expect(request).toHaveBeenCalledWith({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0xa729" }],
    });
  });
});
