# Progress Tracker

Update this file after every meaningful implementation change. Mark work complete only after verification.

## Current Phase

**Phase 0 — Product and architecture definition**

Status: documentation baseline complete; implementation not yet started or verified in a repository.

## Current Goal

Establish the application skeleton, Etherlink chain configuration, official Morpho contract registry, and a reviewed initial vault allowlist before building the read-only markets page.

## Completed

- Defined the product as a non-custodial Morpho Earn interface on Etherlink.
- Chosen MetaMorpho Vault V1.1 as the current Etherlink MVP integration.
- Defined “any-token deposit” correctly as a future swap-then-deposit flow.
- Separated Atlas leveraged looping from the simple Earn MVP.
- Defined project scope, core flow, success criteria, and security boundaries.
- Defined architecture, data-source hierarchy, code standards, UI direction, and AI workflow rules.
- Recorded official Morpho Etherlink baseline addresses from the provided Morpho documentation.
- **Unit 1 — Repository Foundation**: Established 3 repositories under `Atlas-Etherlink` organization:
  - `Atlas-Etherlink/frontend`: Next.js 15 App Router, Viem, Wagmi, TanStack Query, Zod, Vitest, Playwright.
  - `Atlas-Etherlink/backend`: DipDup indexer framework baseline for Etherlink EVM.
  - `Atlas-Etherlink/contracts`: Foundry smart contract environment.

## In Progress

- Task 03 - Read-only vault markets: API-backed screen in implementation and verification.

## Next Up

### Unit 2 — Etherlink and Morpho Approved Vault Registry


### Unit 2 — Approved Vault Registry

Acceptance criteria:

- Registry schema includes chain, address, version, asset, curator, risk tier, and feature flags.
- Registry rejects duplicate or malformed addresses.
- Each enabled vault is verified against the expected V1.1 factory and onchain `asset()`.
- No unreviewed permissionless vault is displayed by default.
- Initial approved vault choices and risk rationale are documented.

### Unit 3 — Read-Only Markets Page

Acceptance criteria:

- Vault cards/table render from normalized data.
- Search, filters, sorting, loading, empty, stale, and error states work.
- Net APY, base APY, rewards, TVL, liquidity, risk tier, and curator are clearly labeled.
- API data is validated; unsupported Etherlink fields degrade explicitly.
- Page is responsive and keyboard accessible.

### Unit 4 — Vault Detail and Risk

Acceptance criteria:

- Overview, strategy, allocations, risk, rewards, and activity sections render.
- Underlying asset, fees, roles, queues, caps, timelock, oracles, LLTVs, utilization, liquidity, and pending changes are shown when available.
- Missing data is displayed as unavailable, not guessed.
- Material risk warnings are visible before transaction work begins.

### Unit 5 — Wallet and Exact-Asset Deposit

Acceptance criteria:

- Wallet connection and Etherlink network switching work.
- First-interaction Morpho acknowledgement is required.
- Balance, allowance, preview, and simulation occur before signing.
- Limited approval and deposit transactions complete and refresh shares.
- Rejection, revert, timeout, replacement, and wrong-network states are tested.

### Unit 6 — Withdraw and Redeem

Acceptance criteria:

- Partial asset withdrawal and share redemption are previewed and simulated.
- Full exit uses all shares and avoids avoidable dust.
- Available liquidity and failure states are clear.
- Confirmed receipt refreshes wallet balances and position.

## Later Phases

- Portfolio and robust earnings accounting
- Rewards discovery, display, and verified Etherlink claims
- WXTZ wrapping
- Audited allowlisted swap-and-deposit router
- Monitoring, alerts, and staged production limits
- Vault V2 and Fee Wrapper migration after official Etherlink availability
- Atlas as a separately scoped advanced product

## Open Questions

1. What is the final product name and brand identity?
2. Which two or three Etherlink MetaMorpho V1.1 vaults pass the initial review?
3. Does the Morpho API currently provide complete Etherlink V1.1 vault, rewards, position, and historical data?
4. Which redundant production Etherlink RPC providers will be used?
5. Which price source will provide trustworthy USD values on Etherlink?
6. Which wallet connectors are required at launch?
7. Should the MVP launch with no application fee, a curator agreement, or another V1.1-compatible revenue arrangement?
8. Which jurisdictions and users will the legal and compliance review permit?

## Architecture Decisions

| Decision                                   | Rationale                                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Use Vault V1.1 for MVP                     | Official Etherlink V1.1 factory is documented; V2 Etherlink support is not yet established.          |
| Non-custodial wallets only                 | Users retain assets and ERC-4626 shares; no internal ownership ledger is required.                   |
| Begin with exact underlying asset          | It minimizes contract and swap risk and matches ERC-4626 semantics.                                  |
| Use an approved-vault registry             | Vault deployment is permissionless; listing requires independent review.                             |
| API for rich reads, RPC for critical state | Historical and derived data benefit from indexing, while writes require current authoritative state. |
| Keep Atlas separate                        | Leverage and liquidation risk require distinct contracts, UX, data, and disclosures.                 |
| Delay Fee Wrapper                          | Morpho's Fee Wrapper is a Vault V2 pattern, not the current Etherlink V1.1 MVP.                      |

## Known Risks

- Morpho API coverage for Etherlink may be incomplete.
- Approved vault liquidity and risk parameters require manual review and ongoing monitoring.
- External rewards may not be active or claimable on Etherlink.
- Public RPC rate limits and outages require redundancy.
- Any-token routing materially expands smart-contract, token, DEX, and price-impact risk.
- APY, token price, and withdrawable liquidity can change between display and execution.

## Session Notes

### 2026-08-13 - Frontend Task 03 started

- Added a read-only markets table backed by the versioned Atlas vault API, with
  search, asset filters, and explicit loading, empty, and unavailable states.
- The page presents only API-provided identity, asset, native APY, TVL,
  liquidity, version, and review status. Rewards and risk ratings are not
  invented because they are not present in this API contract.
- Verified the local Next.js same-origin API route against the running backend:
  `atlas.vaults.v1` returned live catalog rows including `Gauntlet USDC Prime`.
  Browser PNG capture remains pending because the in-app browser connection
  timed out repeatedly.

### 2026-08-11

- Replaced the initial documentation templates with a consistent implementation context.
- Source baseline: supplied Morpho developer documentation and Atlas overview.
- No application repository or deployed product was inspected during this documentation step.
- Resume with **Unit 1 — Repository Foundation** after the repository location and package manager are known.

### 2026-11-29 - frontend#10 approved-vault risk display and cross-chain split

- The explorer reads the approved Tezos X vaults (`/api/vaults` → backend `/v1/vaults`) and, separately, the read-only cross-chain rows (`/api/opportunities`), labelled "Not depositable from Tezos X". The browser now goes through same-origin proxy routes, which fixes the CORS dead end.
- Risk tier badge (text plus symbol), human-readable warnings, and a Risk panel with review date, onchain verification block, and deposit status. `canDeposit` requires both `feature_flags` containing `deposit` and `depositable_from_tezos_x`.
- Removed invented data: the default 0.89% rewards APR, the "Clearstar" default curator, guessed exposure icons, the "blue-chip" description, "Rewards Active", and the fake fallback vault on unknown addresses. Null metrics show "Unavailable", never "$0.00". The stray "$" prefix is gone.
- Verification: typecheck, lint (0 errors), 27/27 tests, and production build pass on Node 24 with pnpm 11. Screenshots against live mainnet data are in `context/snapshots/fe-10/`.

### 2026-12-02 - UI system and read-only portfolio

- Applied the shared no-slop-ui rules across Markets, Vault Detail, FAQ, navigation, dialogs, and reusable controls. Added a read-only Portfolio route that reads connected-wallet ERC-4626 positions and marks unsupported USD totals, earnings, and rewards unavailable.
- UI changes are isolated on `feat/no-slop-ui-and-portfolio`, stacked on `feat/unit-6-withdraw`. Existing local transaction-flow edits and fork-test files are outside this UI change.
- Generated Playwright results, reports, and probe images are ignored. Review screenshots and current validation results are attached to the PR.
