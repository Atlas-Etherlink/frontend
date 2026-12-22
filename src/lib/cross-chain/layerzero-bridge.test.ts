import { getAddress, zeroAddress, type Address, type Hash, type PublicClient } from "viem";
import { describe, expect, it, vi } from "vitest";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import type { TxWalletClient } from "@/lib/vault-actions/tx";
import {
  encodeLayerZeroV1AdapterParams,
  ETHERLINK_WRAPPED_TOKEN_BRIDGE,
  executeLayerZeroUsdcBridge,
  layerZeroScanTxUrl,
  quoteLayerZeroUsdcBridge,
} from "./layerzero-bridge";

const USER = getAddress("0x1111111111111111111111111111111111111111");
const BASE_USDC = getAddress("0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
const ETH_USDC = getAddress("0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48");
const FAKE_HASH = "0x38cedaff5e0abc7fefd470e02ddc08e487e28da6552923bfdfc1294d053055a5" as Hash;

describe("LayerZero V1 adapterParams & URL", () => {
  it("encodes 200,000 dst gas to the exact live Etherlink mainnet hex", () => {
    expect(encodeLayerZeroV1AdapterParams(200_000n)).toBe(
      "0x00010000000000000000000000000000000000000000000000000000000000030d40",
    );
    expect(() => encodeLayerZeroV1AdapterParams(0n)).toThrow("greater than zero");
    expect(() => encodeLayerZeroV1AdapterParams(-10n)).toThrow("greater than zero");
  });

  it("builds a LayerZero Scan link", () => {
    expect(layerZeroScanTxUrl(FAKE_HASH)).toBe(`https://layerzeroscan.com/tx/${FAKE_HASH}`);
  });
});

describe("quoteLayerZeroUsdcBridge", () => {
  it("quotes Base (8453) and Ethereum (1) with 0% bridge fee", async () => {
    const readContract = vi.fn(async ({ functionName }: { functionName: string }): Promise<unknown> => {
      switch (functionName) {
        case "localToRemote":
          return BASE_USDC;
        case "withdrawalFeeBps":
          return 0;
        case "minDstGasLookup":
          return 125_000n;
        case "estimateBridgeFee":
          return [302_047_764_172_285_317n, 0n];
        default:
          throw new Error(`unexpected ${functionName}`);
      }
    });
    const publicClient = { readContract } as unknown as PublicClient;

    const baseQuote = await quoteLayerZeroUsdcBridge({
      publicClient,
      destinationChainId: 8453,
      amount: 100_000_000n,
    });
    expect(baseQuote.bridgeAddress).toBe(ETHERLINK_WRAPPED_TOKEN_BRIDGE);
    expect(baseQuote.lzRemoteChainId).toBe(184);
    expect(baseQuote.remoteToken).toBe(BASE_USDC);
    expect(baseQuote.amountOut).toBe(100_000_000n);
    expect(baseQuote.withdrawalFeeBps).toBe(0);
    expect(baseQuote.nativeFeeWei).toBe(302_047_764_172_285_317n);
    expect(baseQuote.dstGas).toBe(200_000n);

    readContract.mockImplementation(async ({ functionName }: { functionName: string }) => {
      switch (functionName) {
        case "localToRemote":
          return ETH_USDC;
        case "withdrawalFeeBps":
          return 0;
        case "minDstGasLookup":
          return 250_000n;
        case "estimateBridgeFee":
          return [3_290_155_179_595_154_560n, 0n];
        default:
          throw new Error(`unexpected ${functionName}`);
      }
    });

    const ethQuote = await quoteLayerZeroUsdcBridge({
      publicClient,
      destinationChainId: 1,
      amount: 500_000_000n,
    });
    expect(ethQuote.lzRemoteChainId).toBe(101);
    expect(ethQuote.dstGas).toBe(250_000n);
    expect(ethQuote.nativeFeeWei).toBe(3_290_155_179_595_154_560n);
  });

  it("fails closed on unsupported chain, zero amount, or mismatched remote token", async () => {
    const publicClient = {
      readContract: vi.fn(async ({ functionName }: { functionName: string }) => {
        if (functionName === "localToRemote") return zeroAddress;
        if (functionName === "withdrawalFeeBps") return 0;
        if (functionName === "minDstGasLookup") return 125_000n;
        return [0n, 0n];
      }),
    } as unknown as PublicClient;

    await expect(
      quoteLayerZeroUsdcBridge({ publicClient, destinationChainId: 999999, amount: 1n }),
    ).rejects.toThrow("not supported");
    await expect(
      quoteLayerZeroUsdcBridge({ publicClient, destinationChainId: 8453, amount: 0n }),
    ).rejects.toThrow("greater than zero");
    await expect(
      quoteLayerZeroUsdcBridge({ publicClient, destinationChainId: 8453, amount: 100n }),
    ).rejects.toThrow("does not match");
  });
});

describe("executeLayerZeroUsdcBridge", () => {
  const sampleQuote = {
    bridgeAddress: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
    localToken: getAddress("0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9"),
    remoteToken: BASE_USDC,
    destinationChainId: 8453,
    lzRemoteChainId: 184,
    amountIn: 10_000_000n,
    amountOut: 10_000_000n,
    withdrawalFeeBps: 0,
    nativeFeeWei: 300_000_000_000_000_000n,
    dstGas: 200_000n,
    adapterParams: encodeLayerZeroV1AdapterParams(200_000n),
    estimatedSeconds: 120,
  };

  function makeClients(xtzBalance: bigint, usdcBalance: bigint) {
    const simulatedRequest = { address: ETHERLINK_WRAPPED_TOKEN_BRIDGE, value: sampleQuote.nativeFeeWei };
    const publicClient = {
      getBalance: vi.fn(async () => xtzBalance),
      readContract: vi.fn(async () => usdcBalance),
      simulateContract: vi.fn(async () => ({ request: simulatedRequest })),
      estimateContractGas: vi.fn(async () => 180_000n),
      waitForTransactionReceipt: vi.fn(async () => ({ status: "success", transactionHash: FAKE_HASH })),
    } as unknown as PublicClient;

    const walletClient = {
      getChainId: vi.fn(async () => ETHERLINK_CHAIN_ID),
      writeContract: vi.fn(async () => FAKE_HASH),
    } as unknown as TxWalletClient;

    return { publicClient, walletClient };
  }

  it("rejects when XTZ messaging fee or USDC balance is insufficient", async () => {
    const lowXtz = makeClients(100n, 20_000_000n);
    await expect(
      executeLayerZeroUsdcBridge({
        publicClient: lowXtz.publicClient,
        walletClient: lowXtz.walletClient,
        account: USER,
        quote: sampleQuote,
      }),
    ).rejects.toThrow("Insufficient XTZ");

    const lowUsdc = makeClients(1_000_000_000_000_000_000n, 1_000_000n);
    await expect(
      executeLayerZeroUsdcBridge({
        publicClient: lowUsdc.publicClient,
        walletClient: lowUsdc.walletClient,
        account: USER,
        quote: sampleQuote,
      }),
    ).rejects.toThrow("Insufficient USDC");
  });

  it("simulates, writes with native XTZ fee value, and returns LayerZero Scan URL", async () => {
    const { publicClient, walletClient } = makeClients(1_000_000_000_000_000_000n, 20_000_000n);
    const phases: string[] = [];

    const result = await executeLayerZeroUsdcBridge({
      publicClient,
      walletClient,
      account: USER,
      quote: sampleQuote,
      onProgress: (p) => phases.push(p.phase),
    });

    expect(publicClient.simulateContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
        functionName: "bridge",
        value: sampleQuote.nativeFeeWei,
        account: USER,
      }),
    );
    expect(walletClient.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: ETHERLINK_WRAPPED_TOKEN_BRIDGE as Address,
        value: sampleQuote.nativeFeeWei,
      }),
    );
    expect(result.hash).toBe(FAKE_HASH);
    expect(result.layerZeroScanUrl).toBe(layerZeroScanTxUrl(FAKE_HASH));
    expect(phases).toEqual(["simulating", "signing", "pending"]);
  });
});
