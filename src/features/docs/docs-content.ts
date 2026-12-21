export interface DocItem {
  heading: string;
  body: string[];
}

export interface DocSection {
  id: string;
  title: string;
  items: DocItem[];
}

export const DOC_SECTIONS: readonly DocSection[] = [
  {
    id: "overview",
    title: "Overview & Custody",
    items: [
      {
        heading: "What is Atlas?",
        body: [
          "Atlas is a non-custodial Earn interface built for Tezos X (Etherlink EVM, chain ID 42793). It aggregates curated Morpho vaults on Tezos X alongside top liquid Morpho V2 and Midnight pools on Base and Ethereum.",
          "Atlas charges a 0% protocol fee. You always interact using your own 0x wallet, and vault shares are minted directly to your address.",
        ],
      },
      {
        heading: "Non-custodial boundary",
        body: [
          "Atlas never holds user funds, private keys, or seed phrases. Every approval, swap, bridge, deposit, withdrawal, and reward claim is simulated before signing and confirmed by a transaction receipt from your wallet.",
        ],
      },
    ],
  },
  {
    id: "protocols",
    title: "Supported Vaults & Protocols",
    items: [
      {
        heading: "Tezos X Morpho V1.1 (MetaMorpho)",
        body: [
          "ERC-4626 vaults deployed directly on Tezos X Mainnet (42793). Exact-asset USDC deposits execute natively on Tezos X without bridging. On-chain TVL, liquidity, collateral exposure, and APY are read at a pinned block.",
        ],
      },
      {
        heading: "Cross-Chain Morpho V2 (Base & Ethereum)",
        body: [
          "Modular Morpho Vault V2 strategies allocating capital across typed adapters (Morpho Market V1, Midnight Fixed-Rate Adapter). Base (8453) offers low exit gas (~$0.01–$0.03), while Ethereum (1) carries higher mainnet gas costs.",
        ],
      },
      {
        heading: "Morpho Midnight (Fixed Rate)",
        body: [
          "Zero-coupon fixed-rate, fixed-maturity lending markets denominated in loan tokens with explicit maturity dates. Fixed APY is derived from discounted orderbook prices.",
        ],
      },
    ],
  },
  {
    id: "flows",
    title: "Depositing, Swapping & Withdrawing",
    items: [
      {
        heading: "Supported Tezos X wallet tokens",
        body: [
          "When depositing into USDC vaults from Tezos X, you can choose USDC, XTZ, WXTZ, or WETH directly from your wallet balance. (USDT is excluded because it is no longer supported on Tezos.)",
          "Exact-asset USDC deposits on Tezos X V1.1 stay 100% direct ERC-4626 with zero swap. Selecting XTZ, WXTZ, or WETH routes a same-chain swap to USDC via LI.FI before depositing.",
        ],
      },
      {
        heading: "Cross-chain step-by-step modal",
        body: [
          "Clicking Deposit or Withdraw opens a review modal displaying live fees upfront (Tezos X origin gas, LI.FI swap fee, bridge fee, target-chain exit gas, vault performance/management fees, and 0% Atlas fee) along with a step tracker showing Pending, Loading, Success, and Failed states.",
          "When cross-chain solver liquidity on Tezos X (42793) is unavailable, the modal guides you through bridging USDC via the official Etherlink Bridge (LayerZero) and resuming the deposit directly on Base or Ethereum.",
        ],
      },
      {
        heading: "Withdrawals & Merkl v4 rewards",
        body: [
          "Withdrawals and full exits (redeem) execute directly on the vault's chain (Tezos X, Base, or Ethereum) with automatic network switching in your wallet. Eligible Merkl v4 incentive rewards can be claimed directly against the canonical Merkl Distributor proxy.",
        ],
      },
    ],
  },
  {
    id: "metrics",
    title: "Key Metrics Explained",
    items: [
      {
        heading: "Net APY, Base APY & Rewards APR",
        body: [
          "Net APY reflects the total annualized yield after vault performance and management fees, combining variable Base APY (borrower interest) and optional Rewards APR (Merkl / token incentives). Yields are variable and never guaranteed.",
        ],
      },
      {
        heading: "Total Deposits & Liquidity",
        body: [
          "Total Deposits is the total assets supplied to the vault. Liquidity is the portion immediately withdrawable right now without waiting for borrowers to repay.",
        ],
      },
      {
        heading: "LLTV & Utilization",
        body: [
          "LLTV (Liquidation Loan-To-Value) is the maximum borrow ratio allowed against a market's collateral before liquidation can occur. Utilization is the percentage of supplied liquidity currently borrowed. Higher utilization increases yield but can temporarily reduce instant withdrawal liquidity.",
        ],
      },
      {
        heading: "Vault Fees",
        body: [
          "Performance fee is taken only from earned yield (not principal). Management fee (applicable on some Vault V2 strategies) is an annualized percentage charged on assets under management. Atlas itself charges 0%.",
        ],
      },
    ],
  },
  {
    id: "risks",
    title: "Security & Beta Disclaimer",
    items: [
      {
        heading: "Beta status & liability",
        body: [
          "Atlas is currently in beta and provided as-is without warranties of any kind. Atlas is not responsible for any losses resulting from smart-contract bugs, oracle failures, curator decisions, depegs, bridge incidents, slippage, or market volatility.",
        ],
      },
      {
        heading: "Best practices",
        body: [
          "Always verify the destination vault address, network, fees, and transaction simulation before signing in your wallet. Start with small test amounts, keep gas tokens (XTZ on Tezos X, ETH on Base/Ethereum) available for exits, and review each vault's market allocations and LLTV.",
        ],
      },
    ],
  },
];
