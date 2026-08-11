# Architecture Context

## Architecture Status

- **Target network:** Etherlink Mainnet, chain ID `42793`
- **Gas token:** XTZ
- **Current vault integration:** MetaMorpho Vault V1.1 / ERC-4626
- **Wallet model:** non-custodial wallets only
- **MVP transaction model:** direct exact-underlying vault calls
- **Future model:** audited swap-and-deposit router and Vault V2 migration

## Stack

| Layer             | Technology                                         | Role                                                               |
| ----------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| Web framework     | Next.js + React + TypeScript                       | Routing, rendering, and application shell                          |
| Styling           | Tailwind CSS + accessible headless primitives      | Responsive design system and UI composition                        |
| Wallet            | Wagmi + Viem + WalletConnect-compatible connector  | Wallet state, chain switching, reads, simulation, and writes       |
| Async state       | TanStack Query                                     | Cached API and RPC reads with controlled invalidation              |
| Validation        | Zod                                                | Validation of API responses, config, addresses, and unknown inputs |
| Morpho data       | Morpho GraphQL API where supported                 | Discovery, APY, rewards, positions, and history                    |
| Onchain data      | Etherlink RPC                                      | Authoritative transaction-critical state and fallback reads        |
| Indexing fallback | Small event indexer + PostgreSQL, only if required | Etherlink vault history and derived metrics absent from Morpho API |
| Contracts         | Solidity + Foundry, later phase                    | Allowlisted swap-and-deposit routing                               |
| Testing           | Vitest, Testing Library, Playwright, Foundry       | Unit, component, end-to-end, fork, fuzz, and invariant coverage    |

## Proposed Repository Layout (Atlas-Etherlink Organization)

The project consists of three dedicated repositories hosted under the **Atlas-Etherlink** GitHub Organization (`https://github.com/Atlas-Etherlink`):

```text
Atlas-Etherlink Repositories:
├── 1. frontend (https://github.com/Atlas-Etherlink/frontend)
│   ├── src/app/
│   ├── src/components/
│   ├── src/features/
│   ├── src/lib/chain-config/    # Etherlink definition and official addresses
│   ├── src/lib/morpho-data/     # API queries, schemas, adapters, metrics
│   ├── src/lib/vault-actions/   # ERC-4626 reads, previews, simulations, writes
│   └── src/lib/ui/              # UI design tokens and primitives
├── 2. backend (https://github.com/Atlas-Etherlink/backend)
│   ├── dipdup.yaml              # DipDup indexer for Etherlink EVM
│   ├── pyproject.toml / requirements.txt
│   └── indexer pipelines & storage
└── 3. contracts (https://github.com/Atlas-Etherlink/contracts)
    ├── foundry.toml
    ├── src/                     # Future DepositRouter & smart contracts
    └── test/                    # Unit, fork, fuzz, and invariant tests
```

If the existing repository uses a different structure, preserve it and map these ownership boundaries onto the closest existing folders.

## System Boundaries

- `chain-config` owns chain IDs, RPC configuration, explorer URLs, official Morpho addresses, token metadata, and approved-vault records.
- `morpho-data` owns GraphQL queries, API validation, RPC fallback adapters, caching policy, and normalized read models. It never signs transactions.
- `vault-actions` owns ERC-20/ERC-4626 balance, allowance, preview, simulation, approval, deposit, withdraw, and redeem logic. It does not own presentation.
- `token-routing` owns quote validation and future swap route construction. It cannot silently bridge assets or call arbitrary targets.
- `ui` owns visual primitives and tokens. It has no protocol business logic.
- page and feature components orchestrate user intent and render state but delegate protocol operations to typed domain modules.
- the optional indexer stores public chain-derived data only. It is not authoritative for transaction-critical values.
- the future `DepositRouter` performs one atomic allowlisted swap and deposit. It does not custody ongoing balances or user positions.

## Read Architecture

Use a layered data policy:

1. **Registry:** begin from the application's manually reviewed approved-vault list.
2. **Morpho API:** obtain discovery, historical APY, rewards, allocations, earnings, and activity when Etherlink is indexed.
3. **RPC fallback:** fill unsupported current-state fields directly from verified contracts.
4. **Pre-sign refresh:** always re-read critical state and simulate immediately before a user signs.

Transaction-critical fields include:

- `vault.asset()` and token decimals
- user token balance and allowance
- user vault-share balance
- `previewDeposit`, `previewWithdraw`, and `previewRedeem`
- vault caps and pause state where applicable
- available withdrawal liquidity
- wallet chain ID and account

Do not let stale cached API data determine transaction calldata.

## Direct Deposit Flow

```mermaid
sequenceDiagram
    participant U as User wallet
    participant A as Earn app
    participant T as Underlying token
    participant V as ERC-4626 vault
    A->>V: Read asset and previewDeposit
    A->>T: Read balance and allowance
    A->>V: Simulate deposit
    U->>T: Approve limited amount if needed
    U->>V: deposit(assets, user)
    V-->>U: Mint vault shares
    A->>V: Refresh balance and position
```

For a full exit, use `redeem(allShares, user, user)`. Use `withdraw` when the user specifies an exact asset amount and `redeem` when the user specifies shares.

## Future Any-Token Flow

Each ERC-4626 vault accepts only its configured underlying asset. A future any-token action is:

```mermaid
flowchart LR
    A[Allowlisted input] --> B[Validated DEX swap]
    B --> C[Vault asset]
    C --> D[ERC-4626 deposit]
    D --> E[Shares to user]
```

The router must validate the input token, vault, vault asset, swap target, deadline, minimum vault assets, and minimum shares. It must use balance-difference accounting, reentrancy protection, safe approval handling, residual refunds, and detailed events. It must not accept arbitrary external-call targets.

## Storage Model

- **Wallet/onchain:** user assets, vault shares, approvals, deposits, withdrawals, and reward claims.
- **Static reviewed registry:** vault allowlist, token allowlist, risk tier, display metadata, and feature flags. Prefer a versioned, signed artifact or reviewed source-controlled configuration.
- **API/query cache:** disposable public read data; never user funds or authoritative ownership.
- **Optional database:** indexed public events, APY snapshots, notification preferences, and analytics. Do not store private keys, seed phrases, signatures, or raw wallet secrets.
- **Browser storage:** first-interaction disclaimer acknowledgement and non-sensitive UI preferences. Never treat browser storage as proof of onchain state.

## Authentication and Access Model

- No account is required for public market browsing.
- A connected wallet is the actor for transaction preparation and signing.
- The frontend never receives or stores private keys or seed phrases.
- Connected address is not assumed to prove offchain identity.
- Administrative changes to reviewed registries or future router settings require an explicit governed process and multisig where onchain.

## Yield and Rewards Model

- Native vault yield increases assets represented by each share and is realized through redemption.
- External rewards are separate incentives and may require a Merkl claim.
- Prefer Morpho-provided net APY fields when available; avoid double-counting reward APR.
- UI calculations must label estimates, time windows, fees, and reward expiry.
- Reward claiming remains disabled until the distributor, campaign, token, recipient, amount, proof, and Etherlink chain are verified.

## Version and Revenue Boundaries

- The MVP follows Vault V1.1 behavior on Etherlink.
- Do not expose Vault V2 management fees, V2 gates, or fee-wrapper behavior as current V1.1 features.
- Initial revenue choices are no app fee, a curator agreement, a dedicated V1.1 vault fee arrangement, or an audited splitter.
- Adopt the Morpho Fee Wrapper only after official Vault V2 Etherlink deployment and compatibility are confirmed.

## Invariants

1. Users hold vault shares directly; the application does not maintain an internal custodial balance.
2. The application never sends a write transaction on a chain other than the explicitly selected supported chain.
3. Every enabled vault is in the reviewed registry and matches the expected factory, version, and underlying asset.
4. Transaction calldata uses freshly read and validated addresses, amounts, previews, and account state.
5. A displayed success state requires a successful receipt and a refreshed onchain position.
6. Native yield, reward APR, and app/vault fees are never silently combined or double-counted.
7. No component promises guaranteed yield or immediate liquidity.
8. Cross-chain bridging is never hidden inside a normal deposit action.
9. Future swap execution cannot call an arbitrary target and must enforce both minimum assets and minimum shares.
10. Atlas leveraged positions remain isolated from Earn vault positions in contracts, data models, UI, and risk language.

## Production Configuration Baseline

```ts
export const etherlinkContracts = {
  morpho: "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e",
  vaultV1Factory: "0x997a79c3C04c5B9eb27d343ae126bcCFb5D74781",
  publicAllocator: "0x8b8B1bd41d36c06253203CD21463994aB752c1e6",
  bundler3: "0x69dc8086191437b55775b79C730BB3876397e7D1",
  generalAdapter1: "0xEabdAC78A7f0a9B3dF0e23D69A5a5fF7f580a910",
} as const;
```

Verify official addresses before deployment. Production should use redundant RPC providers and must not silently fall back to another network.
