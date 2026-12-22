import { encodeAbiParameters, getAddress, isAddress, zeroAddress, type Address, type Hex } from "viem";
import { isValidTezosImplicitAddress } from "./alias";
import { NAC_MICHELSON_GATEWAY } from "./config";

export interface NacCallEvmOperation {
  kind: "transaction";
  to: typeof NAC_MICHELSON_GATEWAY;
  amount: number;
  parameter: {
    entrypoint: "call_evm";
    value: {
      prim: "Pair";
      args: [
        { string: Address },
        { string: string },
        { bytes: string },
        { prim: "None" },
      ];
    };
  };
}

function assertNonZeroAddress(address: string, label: string): Address {
  if (!isAddress(address)) {
    throw new Error(`Invalid ${label} address.`);
  }
  const checksummed = getAddress(address);
  if (checksummed === zeroAddress) {
    throw new Error(`${label} cannot be the zero address.`);
  }
  return checksummed;
}

function assertPositiveAmount(amount: bigint, label: string): void {
  if (amount <= 0n) {
    throw new Error(`${label} must be greater than zero.`);
  }
}

/**
 * Builds a single Micheline `%call_evm` transaction targeting the enshrined NAC gateway.
 * `abiParamsHex` must be ABI-encoded WITHOUT the 4-byte function selector.
 */
export function buildCallEvmOperation(input: {
  destination: Address;
  signature: string;
  abiParamsHex?: Hex;
  mutezAmount?: number;
}): NacCallEvmOperation {
  const destination = assertNonZeroAddress(input.destination, "destination");
  const signature = input.signature.trim();
  if (!signature || !signature.includes("(") || !signature.endsWith(")")) {
    throw new Error("Invalid EVM function signature.");
  }
  const mutezAmount = input.mutezAmount ?? 0;
  if (!Number.isInteger(mutezAmount) || mutezAmount < 0) {
    throw new Error("mutezAmount must be a non-negative integer.");
  }

  const rawHex = input.abiParamsHex ?? "0x";
  const stripped = rawHex.replace(/^0x/i, "");
  if (stripped.length % 2 !== 0 || (stripped.length > 0 && !/^[0-9a-fA-F]+$/.test(stripped))) {
    throw new Error("abiParamsHex must be valid even-length hex.");
  }

  return {
    kind: "transaction",
    to: NAC_MICHELSON_GATEWAY,
    amount: mutezAmount,
    parameter: {
      entrypoint: "call_evm",
      value: {
        prim: "Pair",
        args: [
          { string: destination },
          { string: signature },
          { bytes: stripped },
          { prim: "None" },
        ],
      },
    },
  };
}

/**
 * Builds an exact-approval `[approve, deposit]` batch for a `tz1` caller.
 * Enforces NAC Invariant #2: share `receiver` is strictly `callerAlias`.
 */
export function buildNacApproveAndDepositBatch(input: {
  token: Address;
  vault: Address;
  assets: bigint;
  callerAlias: Address;
}): [NacCallEvmOperation, NacCallEvmOperation] {
  const token = assertNonZeroAddress(input.token, "token");
  const vault = assertNonZeroAddress(input.vault, "vault");
  const callerAlias = assertNonZeroAddress(input.callerAlias, "callerAlias");
  assertPositiveAmount(input.assets, "Deposit amount");

  const approveParams = encodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }],
    [vault, input.assets],
  );
  const depositParams = encodeAbiParameters(
    [{ type: "uint256" }, { type: "address" }],
    [input.assets, callerAlias],
  );

  return [
    buildCallEvmOperation({
      destination: token,
      signature: "approve(address,uint256)",
      abiParamsHex: approveParams,
    }),
    buildCallEvmOperation({
      destination: vault,
      signature: "deposit(uint256,address)",
      abiParamsHex: depositParams,
    }),
  ];
}

/**
 * Builds an exact-approval `[approve, depositForSelf]` batch targeting `AtlasNacEntry`.
 * `AtlasNacEntry` verifies dynamically on-chain via low-level `staticcall` to the
 * enshrined NAC precompile that `tezosAddress` resolves to `msg.sender`.
 */
export function buildNacEntryDepositBatch(input: {
  token: Address;
  nacEntry: Address;
  tezosAddress: string;
  assets: bigint;
  minShares: bigint;
}): [NacCallEvmOperation, NacCallEvmOperation] {
  const token = assertNonZeroAddress(input.token, "token");
  const nacEntry = assertNonZeroAddress(input.nacEntry, "nacEntry");
  const tezosAddress = input.tezosAddress.trim();
  if (!isValidTezosImplicitAddress(tezosAddress)) {
    throw new Error("Enter a valid Tezos implicit address (tz1, tz2, tz3, or tz4).");
  }
  assertPositiveAmount(input.assets, "Deposit amount");
  if (input.minShares < 0n) {
    throw new Error("minShares must be non-negative.");
  }

  const approveParams = encodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }],
    [nacEntry, input.assets],
  );
  const depositParams = encodeAbiParameters(
    [{ type: "string" }, { type: "uint256" }, { type: "uint256" }],
    [tezosAddress, input.assets, input.minShares],
  );

  return [
    buildCallEvmOperation({
      destination: token,
      signature: "approve(address,uint256)",
      abiParamsHex: approveParams,
    }),
    buildCallEvmOperation({
      destination: nacEntry,
      signature: "depositForSelf(string,uint256,uint256)",
      abiParamsHex: depositParams,
    }),
  ];
}

/**
 * Builds a `withdraw(assets, callerAlias, callerAlias)` operation.
 * Enforces NAC Invariant #2: `receiver` and `owner` are strictly `callerAlias`.
 */
export function buildNacWithdrawOperation(input: {
  vault: Address;
  assets: bigint;
  callerAlias: Address;
}): NacCallEvmOperation {
  const vault = assertNonZeroAddress(input.vault, "vault");
  const callerAlias = assertNonZeroAddress(input.callerAlias, "callerAlias");
  assertPositiveAmount(input.assets, "Withdraw amount");

  const params = encodeAbiParameters(
    [{ type: "uint256" }, { type: "address" }, { type: "address" }],
    [input.assets, callerAlias, callerAlias],
  );

  return buildCallEvmOperation({
    destination: vault,
    signature: "withdraw(uint256,address,address)",
    abiParamsHex: params,
  });
}

/**
 * Builds a `redeem(shares, callerAlias, callerAlias)` operation.
 * Enforces NAC Invariant #2: `receiver` and `owner` are strictly `callerAlias`.
 */
export function buildNacRedeemOperation(input: {
  vault: Address;
  shares: bigint;
  callerAlias: Address;
}): NacCallEvmOperation {
  const vault = assertNonZeroAddress(input.vault, "vault");
  const callerAlias = assertNonZeroAddress(input.callerAlias, "callerAlias");
  assertPositiveAmount(input.shares, "Redeem shares");

  const params = encodeAbiParameters(
    [{ type: "uint256" }, { type: "address" }, { type: "address" }],
    [input.shares, callerAlias, callerAlias],
  );

  return buildCallEvmOperation({
    destination: vault,
    signature: "redeem(uint256,address,address)",
    abiParamsHex: params,
  });
}
