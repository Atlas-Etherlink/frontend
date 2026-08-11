# AI Workflow Rules

## Purpose

These rules govern AI-assisted development of Morpho Etherlink Earn. The context files define the product, architecture, interface, code conventions, and current status. Implement against them; do not invent protocol behavior or silently broaden scope.

## Required Reading Order

Before making changes, read:

1. `project-overview.md`
2. `architecture.md`
3. `code-standards.md`
4. `ui-context.md` for frontend work
5. `progress-tracker.md`
6. The relevant Morpho and Etherlink primary documentation for the feature

Repository instructions and existing code patterns also apply. When documents conflict, stop and record the conflict instead of guessing.

## Development Approach

- Use a spec-driven, vertical-slice workflow.
- Work on one independently verifiable feature unit at a time.
- Inspect existing code, tests, configuration, and worktree state before editing.
- Preserve user changes and unrelated work.
- Prefer the smallest complete change that satisfies the current acceptance criteria.
- Keep protocol integration, data, UI, and tests aligned within each slice.
- Record meaningful decisions and progress before ending a development session.

## Phase Discipline

Follow this order unless the user explicitly changes it:

1. Repository foundation and chain configuration
2. Read-only approved-vault explorer
3. Vault detail and risk transparency
4. Wallet connection and wrong-network handling
5. Exact-underlying approval and deposit
6. Partial withdrawal and full redemption
7. Portfolio and earnings
8. Rewards display and, only if verified, claims
9. WXTZ wrapping
10. Audited allowlisted swap-and-deposit routing
11. Vault V2 migration after official Etherlink support

Do not begin leveraged Atlas work as part of the Earn MVP.

## Scoping Rules

- One unit should have one primary user outcome and a short verification path.
- Do not combine unrelated pages, protocol calls, migrations, or contracts in one task.
- Separate read-only UI from transaction writes when the data model is not yet stable.
- Separate exact-underlying deposits from swaps and bridges.
- Separate rewards display from rewards claiming.
- Separate Vault V1.1 behavior from future Vault V2 behavior.
- If a unit cannot be reviewed and tested end to end in one iteration, split it.

## Protocol Truth Rules

- ERC-4626 vaults accept one underlying asset. Never describe a vault as accepting arbitrary tokens without a separate validated swap.
- Etherlink Mainnet is chain ID `42793`; never silently fall back to another chain.
- Use reviewed vault and token addresses as identity; do not trust names or symbols.
- Re-read and simulate transaction-critical state before signing.
- Never promise fixed yield, guaranteed rewards, or guaranteed immediate withdrawal.
- Keep native share-price yield, external rewards, and fees distinct.
- Do not enable a Merkl claim without verified Etherlink campaign and distributor data.
- Do not use Vault V2 or Fee Wrapper behavior on the current Vault V1.1 MVP.

## Security Rules

- Never request, display, store, or log a seed phrase or private key.
- Never approve or call an address that is not validated against configuration and onchain state.
- Default to exact or limited token approvals.
- Simulate every write and require a successful receipt before showing success.
- Reject stale swap quotes, expired deadlines, unsupported tokens, and unapproved vaults.
- A future router must not accept arbitrary call targets and must enforce both minimum assets and minimum shares.
- Any production contract handling swap-and-deposit must be independently audited.
- Never weaken security checks merely to make a test pass.

## Handling Missing Requirements

When a requirement is ambiguous or missing:

1. Search the relevant context file and primary documentation.
2. If evidence resolves it, update the appropriate context file with the decision.
3. If it materially affects product behavior, security, custody, fees, or supported assets, add it under **Open Questions** in `progress-tracker.md` and ask the user.
4. Continue only on unaffected work.

Do not invent contract addresses, token addresses, vaults, reward campaigns, APY values, risk scores, or legal terms.

## Protected Areas

Do not modify without explicit instruction:

- generated UI-library internals
- vendored or third-party code
- deployment keys, secrets, and environment credentials
- production contract addresses or approved-vault registry entries
- existing contract deployments
- legal disclaimer wording
- security and risk thresholds
- Atlas contracts or leveraged-strategy modules

## Documentation Synchronization

Update context when implementation changes:

- `project-overview.md` for product scope and acceptance criteria
- `architecture.md` for boundaries, data flows, dependencies, storage, or invariants
- `code-standards.md` for durable coding conventions
- `ui-context.md` for reusable visual or interaction rules
- `progress-tracker.md` after every meaningful implementation change

Do not rewrite historical completed entries. Append concise dated session notes when useful.

## Verification Rules

For each feature unit:

1. Run the narrowest relevant tests while developing.
2. Verify loading, empty, error, and success states.
3. For transactions, test wrong network, rejection, revert, replacement, and confirmed receipt.
4. Run typecheck and lint.
5. Run the production build.
6. Run broader tests when shared code or protocol boundaries changed.
7. Record the exact verification result in `progress-tracker.md`.

Do not claim a command passed unless it was run successfully in the current worktree.

## Definition of Done for a Unit

A feature unit is complete only when:

- its acceptance criteria are met end to end
- relevant tests pass
- typecheck, lint, and build pass, or documented pre-existing failures are clearly isolated
- accessibility and responsive behavior are checked for UI work
- architecture invariants remain intact
- no unrelated files were changed
- `progress-tracker.md` reflects completed work, next work, decisions, and blockers

## Git and Handoff Rules

- Keep commits focused and describe the user outcome.
- Do not mix formatting-only changes with protocol behavior unless necessary.
- Do not discard or overwrite user changes.
- Before handoff, summarize changed files, verification performed, remaining risks, and the exact next unit.
- Do not push, publish, deploy, or open a pull request unless the user requests it.
