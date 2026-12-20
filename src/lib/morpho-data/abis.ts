import { parseAbi } from "viem";

/** Read-only subset of MetaMorpho V1.1 used by the vault detail page. */
export const metaMorphoV11Abi = parseAbi([
  "function owner() view returns (address)",
  "function curator() view returns (address)",
  "function guardian() view returns (address)",
  "function timelock() view returns (uint256)",
  "function fee() view returns (uint96)",
  "function feeRecipient() view returns (address)",
  "function MORPHO() view returns (address)",
  "function asset() view returns (address)",
  "function totalAssets() view returns (uint256)",
  "function symbol() view returns (string)",
  "function supplyQueueLength() view returns (uint256)",
  "function withdrawQueueLength() view returns (uint256)",
  "function supplyQueue(uint256) view returns (bytes32)",
  "function withdrawQueue(uint256) view returns (bytes32)",
  "function config(bytes32) view returns (uint184 cap, bool enabled, uint64 removableAt)",
  "function pendingCap(bytes32) view returns (uint192 value, uint64 validAt)",
  "function pendingTimelock() view returns (uint192 value, uint64 validAt)",
  "function pendingGuardian() view returns (address value, uint64 validAt)",
]);

/** Read-only subset of Morpho (Blue) core. */
export const morphoCoreAbi = parseAbi([
  "function idToMarketParams(bytes32) view returns (address loanToken, address collateralToken, address oracle, address irm, uint256 lltv)",
  "function market(bytes32) view returns (uint128 totalSupplyAssets, uint128 totalSupplyShares, uint128 totalBorrowAssets, uint128 totalBorrowShares, uint128 lastUpdate, uint128 fee)",
  "function position(bytes32, address) view returns (uint256 supplyShares, uint128 borrowShares, uint128 collateral)",
]);

export const erc20MetadataAbi = parseAbi([
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
]);

/** Morpho Blue Interest Rate Model (IIrm) view interface for block-pinned APY calculation. */
export const irmAbi = parseAbi([
  "function borrowRateView((address loanToken, address collateralToken, address oracle, address irm, uint256 lltv) marketParams, (uint128 totalSupplyAssets, uint128 totalSupplyShares, uint128 totalBorrowAssets, uint128 totalBorrowShares, uint128 lastUpdate, uint128 fee) market) view returns (uint256)",
]);
