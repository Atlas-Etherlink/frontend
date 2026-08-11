# Code Standards

## General

- Keep modules small, typed, and single-purpose.
- Fix root causes; do not hide protocol or data failures behind optimistic UI.
- Separate presentation, normalized read models, transaction preparation, and contract writes.
- Prefer explicit domain names such as `vaultAssets`, `vaultShares`, and `rewardApr`; avoid ambiguous names such as `amount` or `yield` at boundaries.
- Do not add a dependency when the existing stack provides a clear, maintained solution.
- Never hardcode production addresses inside components.
- Treat wallet, RPC, API, token metadata, and contract return values as untrusted input.

## TypeScript

- Enable strict mode and keep it passing.
- Avoid `any`. Use `unknown` at external boundaries and validate before narrowing.
- Use Viem's `Address` and `Hex` types for EVM values.
- Represent token and share quantities as `bigint`; never use JavaScript `number` for onchain amounts.
- Parse and format units only at UI boundaries with the correct token decimals.
- Validate configuration and external API responses with Zod.
- Use discriminated unions for transaction and query states.
- Make unsupported states explicit rather than returning `undefined` broadly.
- Keep chain ID, address, vault version, and asset identity in domain types so cross-chain or cross-vault mixups are harder.

## Next.js and React

- Default to server-rendered components for static shells and public content.
- Add `"use client"` only where wallet, browser, or interactive state requires it.
- Keep protocol calls out of presentational components.
- Put feature-specific orchestration under `features/`; keep reusable primitives under `ui/` or `components/ui/`.
- Use TanStack Query for asynchronous server state; do not duplicate it into ad hoc global stores.
- Query keys must include chain ID, account where relevant, vault address, and data version.
- Invalidate and re-read affected balances and positions after confirmed receipts.
- Never render stale account data after the connected account or chain changes.

## Onchain Reads and Writes

- Check the connected chain ID before every simulation and write.
- Resolve the vault's `asset()` onchain and compare it to reviewed configuration.
- Re-read balance, allowance, preview values, caps, and liquidity immediately before transaction simulation.
- Simulate every contract write before requesting a signature.
- Use exact or limited approvals by default; unlimited approval requires an explicit product decision and clear UI.
- Wait for the approval receipt before simulating a dependent deposit.
- Use `deposit(assets, receiver)` for deposits.
- Use `redeem(allShares, receiver, owner)` for full exits to reduce dust.
- Never infer success only from a submitted transaction hash.
- Surface wallet rejection, revert, replacement, timeout, and RPC errors distinctly.
- Link confirmed transactions to the Etherlink explorer.

## Financial Math

- Keep all raw onchain math in integer units.
- Define rounding direction deliberately for every assets/shares conversion.
- Prefer ERC-4626 preview functions over locally recreating vault conversion logic.
- Label APY and USD values as estimates with their timestamp or averaging window.
- Do not add rewards to a net APY field if the upstream field already includes them.
- Do not calculate user earnings solely as current value minus deposit events when transfers or partial exits can occur.
- Add test cases for 6-, 8-, and 18-decimal assets and very small balances.

## Data and Validation

- Start discovery from the reviewed vault registry, not an unfiltered permissionless result set.
- Validate API responses and degrade to explicit unavailable states when fields are absent.
- Use direct RPC reads as authority for transaction-critical current state.
- Keep API-derived historical data and onchain current data visibly distinguishable when timestamps differ.
- Never reuse data from another chain when Etherlink data is unavailable.
- Treat token symbols, names, icons, and vault metadata as display data, not identity; addresses are identity.

## Solidity for the Future Router

- Use a supported stable Solidity version and pinned audited dependencies.
- Follow checks-effects-interactions and add reentrancy protection.
- Validate vault, input token, vault asset, swap target, receiver, deadline, minimum output, and minimum shares.
- Use balance differences for received-token accounting.
- Reset approvals safely for non-standard ERC-20 tokens.
- Return residual user funds within the same transaction when safe.
- Never expose arbitrary external-call capability.
- Emit an event containing user, receiver, input token, input amount, vault, deposited assets, and shares.
- Add unit, fork, fuzz, and invariant tests before deployment.
- Require independent audit and staged limits before production funds are enabled.

## Styling and Accessibility

- Use semantic design tokens from `ui-context.md`; do not scatter hardcoded colors, spacing, radii, or shadows.
- Preserve visible keyboard focus and logical tab order.
- Meet WCAG AA contrast for primary text and controls.
- Use semantic HTML and accessible labels for every form control and icon-only button.
- Do not communicate risk, reward, or transaction status through color alone.
- Respect reduced-motion preferences.
- Format addresses with a shortened visual form while keeping copy and explorer actions available.

## Error Handling and Observability

- Convert low-level RPC and contract errors into useful, non-misleading user messages while preserving diagnostic context in logs.
- Never log private keys, seed phrases, complete signatures, session secrets, or sensitive wallet-provider payloads.
- Add structured context to errors: chain ID, contract address, function, transaction hash, and non-sensitive request ID.
- Distinguish recoverable data failures from blocked transaction conditions.
- Monitoring must never become a second source of truth for user balances.

## Testing Requirements

- Unit-test validation, formatting, APY composition, and transaction-state reducers.
- Component-test loading, empty, error, wrong-network, and success states.
- End-to-end test wallet connection, network switching, approval, deposit, rejection, withdrawal, and full redemption.
- Fork-test against the official Etherlink contracts and approved vaults.
- Test API outage and RPC fallback behavior.
- Test stale quotes, changed previews, insufficient liquidity, cap exhaustion, and transaction replacement.
- A change is not complete until typecheck, lint, relevant tests, and production build pass.

## File Organization

- `frontend/src/lib/chain-config/` — chain definitions, official addresses, token and vault registries
- `frontend/src/lib/morpho-data/` — API queries, validation schemas, normalized models, RPC fallbacks
- `frontend/src/lib/vault-actions/` — ERC-20/ERC-4626 reads, previews, simulations, and writes
- `frontend/src/features/` — user-facing feature orchestration
- `backend/` — DipDup indexer framework configuration (`dipdup.yaml`), indexer pipelines, and REST API
- `contracts/src/` — future narrowly scoped router contracts (Foundry)
- `contracts/test/` — contract tests and invariants (Foundry)
- `context/` — persistent project context and decision records
