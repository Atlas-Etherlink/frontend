/**
 * FAQ copy. Every answer must match what the app does today. Update an answer in the same change
 * that changes the behaviour it describes (for example, when deposits or tz1 access open).
 * Don't add APYs, fees, dates, or legal terms that aren't verified.
 */
export interface FaqItem {
  id: string;
  question: string;
  answer: string[];
}

export interface FaqSection {
  id: string;
  title: string;
  items: FaqItem[];
}

export const FAQ_SECTIONS: FaqSection[] = [
  {
    id: "basics",
    title: "Basics",
    items: [
      {
        id: "what-is-atlas",
        question: "What is Atlas?",
        answer: [
          "Atlas is a non-custodial Earn app for Tezos X. It lists reviewed yield vaults and shows their risks, fees, and liquidity, so you can deposit and withdraw from your own wallet.",
        ],
      },
      {
        id: "what-is-tezos-x",
        question: "What is Tezos X?",
        answer: [
          "Tezos X is Etherlink after its 7.0 \"Ganesha\" upgrade on 21 August 2026. It is one ledger with two interfaces: an EVM interface for 0x accounts and Solidity contracts (chain ID 42793), and a Michelson interface for Tezos accounts and contracts. Native Atomic Composability (NAC) lets the two call each other.",
        ],
      },
      {
        id: "custody",
        question: "Does Atlas hold my funds?",
        answer: [
          "No. You sign every transaction from your own wallet, and vault shares go straight to your address. Atlas never pools user funds.",
          "Atlas will never ask for your seed phrase or private key. Anyone who asks for them is not Atlas.",
        ],
      },
      {
        id: "deposit-today",
        question: "Can I deposit today?",
        answer: [
          "Not yet. Atlas currently lists vaults for review and comparison only. Deposits will open vault by vault, and only after a vault clears review.",
        ],
      },
    ],
  },
  {
    id: "yield-and-fees",
    title: "Yield and fees",
    items: [
      {
        id: "yield-source",
        question: "Where does the yield come from?",
        answer: [
          "Morpho vaults lend deposits to borrowers in Morpho markets. Borrowers pay interest, and the vault passes it on to depositors after the curator's performance fee.",
          "Yield is variable, depends on borrower demand, and is not guaranteed.",
        ],
      },
      {
        id: "apy-unavailable",
        question: "Why does APY say \"Unavailable\"?",
        answer: [
          "Atlas only shows values it can verify. Our data source doesn't report APY for Tezos X vaults yet, and Atlas doesn't compute it yet, so we show \"Unavailable\" instead of a guess.",
        ],
      },
      {
        id: "fees",
        question: "What fees do I pay?",
        answer: [
          "Each vault's curator can take a performance fee on the yield it earns. The vault page shows that fee. You also pay network gas for each transaction.",
          "Atlas doesn't charge a fee today. If that changes, any fee will be shown before you sign.",
        ],
      },
    ],
  },
  {
    id: "risk",
    title: "Risk and withdrawals",
    items: [
      {
        id: "vault-selection",
        question: "How are vaults chosen?",
        answer: [
          "A vault appears only after Atlas reviews it and verifies its on-chain state at a pinned block. The review covers who controls the vault, its timelock, caps, markets, collateral, oracles, and liquidity.",
          "A listing is not a recommendation. Read each vault's risk section before you deposit.",
        ],
      },
      {
        id: "risk-tier",
        question: "What does the risk tier mean?",
        answer: [
          "Standard, Elevated, and High are Atlas's own assessment from the review, not a protocol guarantee. Each vault page lists the warnings behind its tier.",
        ],
      },
      {
        id: "withdraw",
        question: "Can I always withdraw?",
        answer: [
          "You can withdraw up to what the vault's markets can pay out right now. When utilization is high, part of your deposit may have to wait until borrowers repay or new deposits arrive. Each vault page shows \"Withdrawable now\".",
        ],
      },
      {
        id: "main-risks",
        question: "What can go wrong?",
        answer: [
          "You can lose money. The main risks are smart contract bugs, vault owners changing markets or caps (especially when there is no timelock), collateral or oracle failures that leave bad debt, and low liquidity that delays withdrawals.",
        ],
      },
    ],
  },
  {
    id: "networks",
    title: "Networks and roadmap",
    items: [
      {
        id: "tezos-wallet",
        question: "Can I use a Tezos (tz1) wallet?",
        answer: [
          "Not yet. We are testing tz1 access through NAC on the Shadownet testnet. It will launch only after an audit, with exposure limits.",
        ],
      },
      {
        id: "protocols",
        question: "Which protocols does Atlas support?",
        answer: [
          "Morpho vaults on Tezos X come first. We are also looking at other yield sources such as Midas, Gearbox, and Aave. Each new protocol starts read-only and opens for deposits only after its own review.",
        ],
      },
      {
        id: "other-chains",
        question: "What is \"Other chains (read-only)\"?",
        answer: [
          "These are vaults on other chains, shown for comparison only. You can't deposit into them from Tezos X through Atlas.",
        ],
      },
      {
        id: "testnets",
        question: "What are Previewnet and Shadownet?",
        answer: [
          "They are Tezos X test networks. You can switch to them from the footer. They never show mainnet vaults or mainnet data.",
        ],
      },
    ],
  },
];
