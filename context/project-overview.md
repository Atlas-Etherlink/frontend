# Atlas — Project Overview Context

> Status: planning baseline  
> Snapshot date: 2026-08-11  
> Working title: **Atlas**  
> Purpose: persistent context for product design, implementation, review, and future coding-agent sessions.

## 1. Executive summary

Atlas is a non-custodial web application that lets users discover approved Morpho vaults on Etherlink, deposit assets, receive ERC-4626 vault shares directly in their wallets, monitor yield and rewards, and withdraw their position.

The first production release must use **Morpho Vault V1.1**, because Morpho's official contract registry currently lists Morpho core, the MetaMorpho V1.1 factory, Public Allocator, Bundler3, and GeneralAdapter1 on Etherlink, but does not list an official Vault V2 factory for Etherlink.

The product should be architected so Vault V2 and Fee Wrappers can be added later without rewriting the frontend or transaction domain model.

The safest MVP is:

> User-controlled Etherlink wallet → reviewed Vault V1.1 → exact underlying-token deposit → ERC-4626 shares held by the user.

"Deposit any token" is a later routing feature. Each ERC-4626 vault accepts one underlying asset, so a different input token must first be swapped into that vault asset.

## 2. Product vision

Make Morpho yield opportunities on Etherlink easy to compare and use while preserving direct user custody and making risk, fees, liquidity, and rewards understandable.

The user should be able to:

1. Connect a self-custodial wallet to Etherlink.
2. Browse an allowlisted set of Morpho vaults.
3. Compare net APY, base APY, rewards, TVL, liquidity, curator, and risk.
4. Deposit the vault's underlying ERC-20 asset.
5. Receive vault shares directly at the user's address.
6. View the current underlying value, earnings, rewards, and withdrawal liquidity.
7. Redeem some or all vault shares.
8. Later, choose another supported Etherlink token and use an audited swap-and-deposit route.

## 4. Current protocol and network baseline

### Etherlink

- EVM-compatible network in the Tezos ecosystem.
- Mainnet chain ID: `42793`.
- Native gas token: `XTZ`.
- Mainnet RPC baseline: `https://node.mainnet.etherlink.com`.
- Explorer: `https://explorer.etherlink.com`.
- Production must use redundant RPC providers and must not silently fall back to a different chain.

### Official Morpho deployments on Etherlink

| Contract                | Address                                      |
| ----------------------- | -------------------------------------------- |
| Morpho core             | `0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e` |
| MetaMorpho Factory V1.1 | `0x997a79c3C04c5B9eb27d343ae126bcCFb5D74781` |
| Public Allocator        | `0x8b8B1bd41d36c06253203CD21463994aB752c1e6` |
| Bundler3                | `0x69dc8086191437b55775b79C730BB3876397e7D1` |
| GeneralAdapter1         | `0xEabdAC78A7f0a9B3dF0e23D69A5a5fF7f580a910` |

These addresses are configuration inputs, not timeless constants. Revalidate them against Morpho's official address registry before deployment or contract interaction.

### Version decision

- **MVP:** Morpho Vault V1.1 only.
- **Do not assume:** an official Etherlink Vault V2 factory, Vault V2 registry, Fee Wrapper deployment path, Paraswap adapter, or Merkl campaign.
- **Migration trigger:** official Vault V2 contracts are listed for Etherlink, relevant API/indexing support is confirmed, and the intended vault configuration passes security review.

## 5. Core domain model

### Vault asset and shares

Each ERC-4626 vault has exactly one underlying ERC-20 returned by `asset()`.

- `assets`: units of the underlying token deposited into or withdrawn from the vault.
- `shares`: proportional ownership units minted by the vault.
- Yield normally appears as an increase in the assets represented by each share.

Core operations:

- `deposit(assets, receiver)` for a specific asset amount.
- `mint(shares, receiver)` for a specific share amount.
- `withdraw(assets, receiver, owner)` for a specific asset amount.
- `redeem(shares, receiver, owner)` for a specific share amount.
- `previewDeposit`, `previewWithdraw`, `previewRedeem`, and conversion functions for transaction previews.

Use `deposit()` for ordinary deposits and `redeem()` for full exits to reduce dust and make intent clear.

### Yield

For a user's current position:

```text
underlying value = user shares × vault total assets / vault total supply
```

The interface must distinguish:

- Native/base vault yield.
- Net yield after the applicable Vault V1.1 fee.
- External rewards APR.
- Historical realized APY.
- Current point-in-time APY.

APY is variable and must not be presented as guaranteed.

### Rewards

Rewards are separate from native vault yield. They may include direct vault campaigns and rewards forwarded from underlying Morpho markets. Current Morpho reward distribution uses Merkl, but the app must enable display or claiming only after confirming Etherlink campaign and distributor support.

Avoid double counting. Prefer Morpho's convenience net-APY field where supported; otherwise explicitly calculate and label each component.

### Fees and revenue

Vault V1.1 and Vault V2 have different fee mechanics. Do not display V2 management-fee behavior for an Etherlink V1.1 vault.

Initial revenue options:

1. No application fee during MVP validation.
2. Commercial agreement with a curator.
3. Dedicated V1.1 vault with an agreed performance-fee split.
4. Audited onchain splitter for a dedicated partnership vault.

Morpho's documented Fee Wrapper is a constrained Vault V2 architecture. It is a future option, not part of the current Etherlink MVP.

## 6. Custody and wallet architecture

Use **non-custodial wallets only** for the MVP.

- Users sign every approval, deposit, withdrawal, redeem, swap, and reward claim.
- Vault shares are minted directly to the user's wallet.
- The application does not pool user funds or maintain an omnibus balance.
- The backend must never require user private keys.
- Smart-wallet support may be added, but user control must remain explicit.

This avoids custodial accounting and makes the onchain position the source of ownership truth.

## 7. Functional scope

### MVP — required

- Etherlink wallet connection and strict chain validation.
- Read-only markets/vault explorer.
- Manually reviewed Vault V1.1 allowlist.
- Vault list with net APY, base APY, rewards status, TVL, liquidity, curator, risk tier, and user position.
- Vault details with strategy allocations, roles, fees, timelock, queues, market risks, and liquidity.
- Exact-underlying approval and deposit.
- Partial withdrawal and full redemption.
- Direct onchain simulation before every write.
- Transaction state, receipt, error recovery, and explorer link.
- Portfolio view and defensible earnings calculation.
- Morpho attribution and first-use disclaimer.
- Desktop and mobile-responsive frontend.

### Post-MVP — gated features

- Native XTZ wrapping to WXTZ where appropriate.
- Any-token swap-and-deposit router.
- Rewards claiming on Etherlink.
- Automated vault discovery with governance workflow.
- Cross-chain deposit flows.
- Vault V2 support.
- Fee Wrapper or other distributor revenue layer.
- Atlas leveraged strategies.

### Explicit non-goals for the first release

- Custodial or omnibus user balances.
- Literally every token as an input.
- Hidden cross-chain bridging.
- Permissionless display of every deployed vault as trusted.
- Leverage or borrowing in the basic Earn flow.
- An unaudited production swap router.
- Guaranteed APY or guaranteed instant liquidity.

## 8. Any-token deposit semantics

"Any token" means any **allowlisted Etherlink token with a safe, sufficiently liquid route** into the selected vault's underlying asset.

Flow:

```text
input token → validated DEX route → vault underlying asset → ERC-4626 deposit → shares to user
```

Reject or explicitly gate:

- Tokens without a valid route.
- Insufficient-liquidity routes.
- Unverified or spoofed token addresses.
- Fee-on-transfer, rebasing, or callback-enabled tokens unless tested and intentionally supported.
- Quotes exceeding slippage or price-impact limits.
- Stale quotes or expired deadlines.

The any-token router requires a separate threat model, invariant suite, independent audit, token/vault/target allowlists, minimum-output protection, minimum-shares protection, balance-difference accounting, reentrancy protection, and residual-fund handling.

## 9. Vault onboarding and risk policy

A vault is not trusted merely because it implements ERC-4626 or was created permissionlessly.

Before allowlisting, verify:

- Factory provenance and vault version.
- Underlying asset address, decimals, provenance, and liquidity.
- Owner, curator, guardian, allocator, and fee recipient.
- Fee, timelock, pending changes, caps, supply queue, and withdrawal queue.
- Underlying Morpho market IDs, collateral, LLTV, oracle, IRM, utilization, and bad-debt exposure.
- Immediately withdrawable liquidity.
- Adequate dead-share deposit to `0x000000000000000000000000000000000000dEaD`.
- UI metadata cannot impersonate a reviewed vault.

For Vault V1.1, bad debt may create a bank-run-style outcome where later exiters bear more of the loss. This must be understood by reviewers and represented in user-facing risk disclosures.

Risk tiers are application assessments, not protocol guarantees. Store the evidence and review timestamp behind every tier.

## 10. Architecture

```text
apps/web
  ├─ markets and vault UI
  ├─ wallet connection
  └─ deposit, redeem, portfolio, and reward flows

packages/chain-config
  └─ Etherlink chain, RPC, explorer, contract, token configuration

packages/morpho-data
  ├─ Morpho API client
  ├─ Etherlink RPC reads
  ├─ vault/market normalization
  └─ indexed historical data fallback

packages/vault-actions
  ├─ approval
  ├─ deposit
  ├─ withdraw/redeem
  └─ simulation and receipt handling

packages/token-routing
  └─ quotes and allowlists; post-MVP only

packages/ui
  └─ reusable design system

contracts
  └─ audited swap-and-deposit router; post-MVP only
```

Recommended technology:

- Next.js, React, and TypeScript.
- Viem and Wagmi.
- TanStack Query.
- Tailwind CSS or an equivalent tokenized design system.
- Zod for boundary validation.
- GraphQL client for Morpho API access.
- Foundry for contract tests.
- Playwright for end-to-end tests.

Critical addresses, ABIs, token lists, vault lists, and feature flags must live outside UI components.

## 11. Data strategy

Use a hybrid model:

1. Probe whether Morpho's public API supports Etherlink (`chainId = 42793`) for the required Vault V1.1 entities and fields.
2. Use the API for discovery, aggregate metrics, history, rewards, and position performance when supported.
3. Read critical signing-time values directly from Etherlink immediately before a transaction.
4. Build an Etherlink indexer if API coverage is absent or incomplete.

Always obtain signing-time truth for:

- `asset()`.
- User balance and allowance.
- `previewDeposit()` or `previewRedeem()`.
- Current shares.
- Caps and transaction availability.
- Current withdrawable liquidity.

An indexer fallback should process factory creation, ERC-4626 deposit/withdraw/transfer events, vault configuration, underlying Morpho market state, fee changes, and periodic APY/TVL snapshots. Reconcile indexed results against RPC state.

## 12. Transaction principles

Every write flow must:

1. Verify chain ID and configured contract address.
2. Validate the vault against the application allowlist.
3. Read the vault asset directly.
4. Parse token decimals safely with bigint arithmetic.
5. Preview and simulate the action.
6. Show expected assets/shares, fees, tolerance, and liquidity constraints.
7. Request only the necessary approval when practical.
8. Wait for and validate the receipt.
9. Re-read the user's position.
10. Show a clear success or recoverable error state.

ERC-4626 has no built-in minimum-received parameter. A router or wrapper that promises slippage protection must enforce minimum assets/shares itself.

## 13. Frontend direction

Take inspiration from Tenor's market-oriented clarity and restrained institutional presentation without copying its branding or implementation.

### Markets page

- Dark, clean visual system.
- Compact navigation and prominent Etherlink network badge.
- Search by vault, asset, curator, or address.
- Filters for asset, risk, rewards, curator, and user ownership.
- Sortable columns: Vault, Net APY, Base APY, Rewards, TVL, Liquidity, Risk, My Position, Action.

### Vault detail page

- Left: performance, strategy, allocations, roles, risks, fees, and activity.
- Right: sticky deposit/withdraw card.
- Tabs: Overview, Strategy, Allocations, Risk, Rewards, Activity.
- Deposit card: payment token, amount, expected vault assets, expected shares, quote/slippage if applicable, gas, approval, confirmation.

### Disclosure hierarchy

- Net APY is variable.
- Rewards may expire.
- Vault value may be affected by bad debt.
- Withdrawals depend on available liquidity.
- Swaps add price-impact and smart-contract risk.
- Bridged tokens add bridge and provenance risk.
- Curator decisions may change vault exposure.

## 14. Security and quality gates

### Frontend and integration

- No float arithmetic for token values.
- Validate 6-, 8-, and 18-decimal assets.
- Reject wrong-chain writes.
- Detect replaced, reverted, and dropped transactions.
- Handle RPC and API failure independently.
- Simulate before write.
- Use allowlisted token and vault metadata.
- Keep approvals visible and revocable.

### Router, when introduced

Required invariants:

```text
shares received >= user minimum
swap output >= user minimum
only approved vaults and swap targets are callable
one user cannot spend another user's funds or allowance
the router retains no unexplained user funds
expired quotes cannot execute
```

Production use requires fork tests against Etherlink state, fuzzing, invariant testing, static analysis, monitoring, emergency controls, and an independent audit.

## 15. Delivery roadmap

### Phase 0 — feasibility and evidence

- Revalidate Etherlink and Morpho contract addresses.
- Confirm live Vault V1.1 candidates and underlying assets.
- Test Morpho API coverage for chain `42793`.
- Confirm Etherlink RPC, explorer, wallet, and DEX behavior.
- Decide the first vault allowlist and risk-review template.

### Phase 1 — read-only product

- Scaffold the frontend and chain configuration.
- Build markets and vault-detail pages with direct RPC fallback.
- Add reviewed vault metadata and risk disclosures.
- Add wallet connection without transaction capability.

### Phase 2 — exact-asset Earn MVP

- Implement approval, deposit, partial withdrawal, and full redemption.
- Add portfolio value, earnings, and transaction history.
- Complete integration, end-to-end, and failure-path testing.
- Ship with a small reviewed vault set.

### Phase 3 — rewards and polish

- Display verified Etherlink rewards without double counting.
- Enable Merkl claims only after onchain and API support is confirmed.
- Add APY/TVL history, notifications, monitoring, and analytics.

### Phase 4 — any-token deposits

- Select and validate Etherlink DEX routing.
- Implement WXTZ wrapping.
- Design, audit, deploy, and monitor the swap-and-deposit router.
- Roll out with a small token allowlist and transaction limits.

### Phase 5 — protocol expansion

- Add Vault V2 only after official Etherlink deployment and support.
- Evaluate Fee Wrapper revenue architecture.
- Add Atlas as a separately reviewed advanced strategy.

## 16. MVP acceptance criteria

The MVP is ready for controlled release when:

- At least one reviewed Etherlink Vault V1.1 can be discovered and verified.
- The user can deposit the exact asset and receive the expected shares.
- The user can redeem all shares without unexplained dust.
- Transaction previews and onchain results reconcile within documented rounding.
- Portfolio value and earnings remain correct across deposits, transfers, partial exits, and full exits.
- Wrong-chain, stale-data, low-liquidity, rejected-signature, reverted-transaction, and RPC-failure cases are tested.
- Every displayed vault has provenance, risk evidence, review date, and clear disclosures.
- No custodial user-fund path exists.
- Morpho attribution and the required first-use disclaimer are present.
- Security review finds no unresolved critical or high-severity issue.

## 17. Open decisions

- Final product name and visual identity.
- Initial Vault V1.1 addresses and underlying token set.
- Whether the product curates its own vault or distributes third-party vaults.
- Risk-tier methodology and reviewer/governance process.
- Etherlink RPC providers and indexer implementation.
- DEX/aggregator for the later any-token route.
- Initial revenue model.
- Supported wallets and smart-wallet roadmap.
- Geography, terms, privacy, sanctions, and financial-promotion requirements.

No production implementation should guess these decisions. Record each resolved decision in this file or an Architecture Decision Record.

## 18. Source-of-truth order

When sources disagree, use this priority:

1. Verified Etherlink onchain contract state and bytecode.
2. Current official Morpho contract-address registry and documentation.
3. Current official Etherlink documentation.
4. Morpho API responses, validated against onchain state.
5. Application configuration and internal indexer.
6. Third-party interfaces and marketing material.

The supplied `Morpho-LLM.txt` is a useful documentation snapshot, not a substitute for revalidating changing deployment or campaign facts before production.

## 19. Primary references

- Morpho Earn — Get started: https://docs.morpho.org/developers/earn/get-started/
- Vault mechanics: https://docs.morpho.org/developers/earn/concepts/vault-mechanics/
- Yield and fees: https://docs.morpho.org/developers/earn/concepts/yield-fees/
- Rewards: https://docs.morpho.org/developers/earn/concepts/rewards/
- Generate revenue: https://docs.morpho.org/developers/earn/concepts/generate-revenue/
- Fee Wrapper: https://docs.morpho.org/developers/earn/concepts/fee-wrapper/
- Wallet structures: https://docs.morpho.org/developers/earn/concepts/wallet-structures/
- Assets flow: https://docs.morpho.org/developers/earn/tutorials/assets-flow/
- Get data: https://docs.morpho.org/developers/earn/tutorials/get-data/
- Earn rewards tutorial: https://docs.morpho.org/developers/earn/tutorials/rewards/
- Morpho developer resources: https://docs.morpho.org/developers/earn/resources/all/
- Morpho contract addresses: https://docs.morpho.org/developers/contracts/addresses/
- Etherlink documentation: https://docs.etherlink.com/
- Tenor markets UI reference: https://app.tenor.finance/markets

## 20. Guidance for future coding agents

Before modifying code:

1. Read this file completely.
2. Inspect the repository and any `AGENTS.md` or local project instructions.
3. Revalidate any changing deployment, API, rewards, token, and DEX facts needed by the task.
4. Preserve the separation between simple Earn vaults and Atlas leveraged strategies.
5. Implement the smallest unfinished roadmap item and its tests.
6. Do not deploy contracts, enable production funds, or broaden allowlists without explicit authorization.
7. Update this context or an ADR when a material assumption changes.
