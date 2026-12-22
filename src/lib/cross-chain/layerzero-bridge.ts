import {
  erc20Abi,
  getAddress,
  isAddressEqual,
  zeroAddress,
  type Address,
  type Hash,
  type Hex,
  type PublicClient,
  type TransactionReceipt,
} from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import { CANONICAL_USDC_BY_CHAIN } from "@/lib/chain-config/chains";
import { assertChain, waitForSuccess, withGasMargin, type TxPhase, type TxWalletClient } from "@/lib/vault-actions/tx";

/**
 * Verified canonical Etherlink `WrappedTokenBridge` returned by `USDC.bridge()` on mainnet (42793).
 * Uses LayerZero V1 messaging and burns `msg.sender`'s bridged USDC directly (no extra approval).
 */
export const ETHERLINK_WRAPPED_TOKEN_BRIDGE: Address = "0x1f8E735f424B7A49A885571A2fA104E8C13C26c7";

/** LayerZero V1 remote chain IDs verified against `WrappedTokenBridge.localToRemote`. */
export const LAYERZERO_V1_CHAIN_IDS: Readonly<Record<number, number>> = {
  1: 101, // Ethereum
  8453: 184, // Base
};

export const DEFAULT_BRIDGE_DST_GAS = 200_000n;
export const PT_UNLOCK = 1;

export const WRAPPED_TOKEN_BRIDGE_ABI = [
  {
    type: "function",
    name: "localToRemote",
    stateMutability: "view",
    inputs: [
      { name: "localToken", type: "address" },
      { name: "remoteChainId", type: "uint16" },
    ],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "withdrawalFeeBps",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint16" }],
  },
  {
    type: "function",
    name: "minDstGasLookup",
    stateMutability: "view",
    inputs: [
      { name: "dstChainId", type: "uint16" },
      { name: "packetType", type: "uint16" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "estimateBridgeFee",
    stateMutability: "view",
    inputs: [
      { name: "remoteChainId", type: "uint16" },
      { name: "useZro", type: "bool" },
      { name: "adapterParams", type: "bytes" },
    ],
    outputs: [
      { name: "nativeFee", type: "uint256" },
      { name: "zroFee", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "bridge",
    stateMutability: "payable",
    inputs: [
      { name: "localToken", type: "address" },
      { name: "remoteChainId", type: "uint16" },
      { name: "amount", type: "uint256" },
      { name: "to", type: "address" },
      { name: "unwrapWeth", type: "bool" },
      {
        name: "callParams",
        type: "tuple",
        components: [
          { name: "refundAddress", type: "address" },
          { name: "zroPaymentAddress", type: "address" },
        ],
      },
      { name: "adapterParams", type: "bytes" },
    ],
    outputs: [],
  },
] as const;

export interface LayerZeroBridgeQuote {
  bridgeAddress: Address;
  localToken: Address;
  remoteToken: Address;
  destinationChainId: number;
  lzRemoteChainId: number;
  amountIn: bigint;
  amountOut: bigint;
  withdrawalFeeBps: number;
  nativeFeeWei: bigint;
  dstGas: bigint;
  adapterParams: Hex;
  estimatedSeconds: number;
}

export interface LayerZeroBridgeProgress {
  phase: TxPhase;
  hash?: Hash | undefined;
}

/**
 * Encodes LayerZero V1 adapterParams (`version=1` + 32-byte destination gas limit).
 * Example: `200_000n` -> `0x00010000000000000000000000000000000000000000000000000000000000030d40`.
 */
export function encodeLayerZeroV1AdapterParams(dstGas: bigint): Hex {
  if (dstGas <= 0n) {
    throw new Error("Destination gas limit must be greater than zero.");
  }
  return `0x0001${dstGas.toString(16).padStart(64, "0")}` as Hex;
}

export function layerZeroScanTxUrl(txHash: Hash): string {
  return `https://layerzeroscan.com/tx/${txHash}`;
}

/**
 * Quotes an in-app USDC bridge from Tezos X (42793) to Base (8453) or Ethereum (1)
 * via Etherlink's canonical `WrappedTokenBridge` (LayerZero V1).
 * Fails closed if the remote token mapping does not match the canonical destination USDC.
 */
export async function quoteLayerZeroUsdcBridge(input: {
  publicClient: PublicClient;
  destinationChainId: number;
  amount: bigint;
}): Promise<LayerZeroBridgeQuote> {
  if (input.amount <= 0n) {
    throw new Error("Bridge amount must be greater than zero.");
  }

  const lzRemoteChainId = LAYERZERO_V1_CHAIN_IDS[input.destinationChainId];
  const localTokenConfig = CANONICAL_USDC_BY_CHAIN[ETHERLINK_CHAIN_ID];
  const remoteTokenConfig = CANONICAL_USDC_BY_CHAIN[input.destinationChainId];

  if (!lzRemoteChainId || !localTokenConfig || !remoteTokenConfig) {
    throw new Error(`In-app LayerZero USDC bridge is not supported for chain ${input.destinationChainId}.`);
  }

  const localToken = getAddress(localTokenConfig.address);
  const expectedRemote = getAddress(remoteTokenConfig.address);

  const [remoteTokenRaw, withdrawalFeeBpsRaw, minDstGasRaw] = await Promise.all([
    input.publicClient.readContract({
      address: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
      abi: WRAPPED_TOKEN_BRIDGE_ABI,
      functionName: "localToRemote",
      args: [localToken, lzRemoteChainId],
    }),
    input.publicClient.readContract({
      address: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
      abi: WRAPPED_TOKEN_BRIDGE_ABI,
      functionName: "withdrawalFeeBps",
    }),
    input.publicClient.readContract({
      address: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
      abi: WRAPPED_TOKEN_BRIDGE_ABI,
      functionName: "minDstGasLookup",
      args: [lzRemoteChainId, PT_UNLOCK],
    }),
  ]);

  const remoteToken = getAddress(remoteTokenRaw);
  if (remoteToken === zeroAddress || !isAddressEqual(remoteToken, expectedRemote)) {
    throw new Error("Bridge remote USDC mapping does not match the canonical destination token.");
  }

  const minDstGas = BigInt(minDstGasRaw);
  const dstGas = minDstGas > DEFAULT_BRIDGE_DST_GAS ? minDstGas : DEFAULT_BRIDGE_DST_GAS;
  const adapterParams = encodeLayerZeroV1AdapterParams(dstGas);

  const [nativeFeeWei] = await input.publicClient.readContract({
    address: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
    abi: WRAPPED_TOKEN_BRIDGE_ABI,
    functionName: "estimateBridgeFee",
    args: [lzRemoteChainId, false, adapterParams],
  });

  const withdrawalFeeBps = Number(withdrawalFeeBpsRaw);
  const feeAssets = (input.amount * BigInt(withdrawalFeeBps)) / 10_000n;
  const amountOut = input.amount - feeAssets;

  return {
    bridgeAddress: ETHERLINK_WRAPPED_TOKEN_BRIDGE,
    localToken,
    remoteToken,
    destinationChainId: input.destinationChainId,
    lzRemoteChainId,
    amountIn: input.amount,
    amountOut,
    withdrawalFeeBps,
    nativeFeeWei,
    dstGas,
    adapterParams,
    estimatedSeconds: input.destinationChainId === 8453 ? 120 : 180,
  };
}

/**
 * Simulates and submits an in-app USDC bridge transaction on Tezos X (42793)
 * through `WrappedTokenBridge.bridge(...)`.
 */
export async function executeLayerZeroUsdcBridge(input: {
  publicClient: PublicClient;
  walletClient: TxWalletClient;
  account: Address;
  quote: LayerZeroBridgeQuote;
  onProgress?: (progress: LayerZeroBridgeProgress) => void;
}): Promise<{ hash: Hash; receipt: TransactionReceipt; layerZeroScanUrl: string }> {
  const { publicClient, walletClient, account, quote, onProgress } = input;
  await assertChain(walletClient, ETHERLINK_CHAIN_ID);

  const [xtzBalance, usdcBalance] = await Promise.all([
    publicClient.getBalance({ address: account }),
    publicClient.readContract({
      address: quote.localToken,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [account],
    }),
  ]);

  if (xtzBalance < quote.nativeFeeWei) {
    throw new Error("Insufficient XTZ on Tezos X to cover the LayerZero messaging fee.");
  }
  if (usdcBalance < quote.amountIn) {
    throw new Error("Insufficient USDC balance on Tezos X for this bridge.");
  }

  const args = [
    quote.localToken,
    quote.lzRemoteChainId,
    quote.amountIn,
    account,
    false,
    { refundAddress: account, zroPaymentAddress: zeroAddress },
    quote.adapterParams,
  ] as const;

  onProgress?.({ phase: "simulating" });
  const { request } = await publicClient.simulateContract({
    address: quote.bridgeAddress,
    abi: WRAPPED_TOKEN_BRIDGE_ABI,
    functionName: "bridge",
    args,
    value: quote.nativeFeeWei,
    account,
  });

  const gasEstimate = await publicClient.estimateContractGas({
    address: quote.bridgeAddress,
    abi: WRAPPED_TOKEN_BRIDGE_ABI,
    functionName: "bridge",
    args,
    value: quote.nativeFeeWei,
    account,
  });

  onProgress?.({ phase: "signing" });
  const hash = await walletClient.writeContract({
    ...request,
    gas: withGasMargin(gasEstimate),
  });

  onProgress?.({ phase: "pending", hash });
  const receipt = await waitForSuccess(publicClient, hash, 120_000);

  return {
    hash,
    receipt,
    layerZeroScanUrl: layerZeroScanTxUrl(hash),
  };
}
