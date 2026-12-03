<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Atlas Frontend — Agent Guide

Non-custodial Earn UI for Tezos X. The current MVP targets Morpho Vault V1.1 on the
Tezos X **EVM interface** (chain ID `42793`). Michelson-interface wallets, multiple
protocols, and cross-chain flows come in later roadmap phases.

Workspace-wide rules, roadmap, and protocol status: `../AGENTS.md` and `../context/`
(when checked out inside the `F:\Atlas` workspace). This repo's own copies of the
context docs are in `context/`. Its progress log is `context/progress-tracker.md`.

## Stack

Next.js **16.3** (App Router; the README still says 15, so trust `package.json`), React 19,
TypeScript strict, Tailwind 4, Privy (`@privy-io/react-auth`), Wagmi + Viem, TanStack
Query, Zod, Vitest + Testing Library (happy-dom), Playwright. Package manager: **pnpm**.

## Commands

```bash
pnpm install
pnpm dev            # local dev server
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest run
pnpm test:e2e       # playwright
pnpm build          # production build; required before calling a unit done
```

## Layout

- `src/app/` — routes. `vaults/[chainId]/[address]/` is the vault detail page.
  `api/vaults/route.ts` proxies the backend catalog.
- `src/features/vaults/` — explorer, detail views, filters, data fetching, types
- `src/components/` — `navbar/`, `hero/`, `modals/`, `providers/` (Privy, Wagmi,
  Query), and `ui/` primitives (Badge, Button, Card, Skeleton, TokenIcon)
- `src/lib/chain-config/` — chain definitions, official addresses, registries
- `src/lib/morpho-data/` — API queries, Zod schemas, normalized models
- `src/lib/vault-actions/` — ERC-20/ERC-4626 reads, previews, simulations, writes
- `scripts/` — one-off asset and API introspection scripts. These aren't part of the app.
- `tests/` — Playwright specs and snapshots

## Rules specific to this repo

- On-chain amounts are `bigint`. Format with token decimals only at the UI edge.
- Validate every backend, API, and RPC response with Zod. Show "unavailable" instead of guessing.
- Query keys include chain ID, account, vault address, and data version.
- Keep protocol calls out of presentational components.
- Keep each protocol behind its own adapter (Morpho V1.1, V2, Midnight, Aave, Youves),
  because they have different share, rate, and maturity semantics. Never treat a
  Midnight fixed-term position or an Aave aToken as an ERC-4626 vault.
- Never present a vault on another chain as depositable from Tezos X until its
  bridge flow ships.
- Snapshot images live in `context/snapshots/`. Update them deliberately, not as a side effect.

## UI Guardrails (no-slop-ui)

All pages follow the restrained `LeoStehlik/no-slop-ui` visual system:

- **Typography:** Single sans-serif (`Inter`) for UI and headings, plus monospace for addresses/hashes, with `tabular-nums` on numeric figures. Never mix serif display fonts (`Playfair Display` / `font-serif`) or use `Segoe UI`.
- **Radius & Surfaces:** `6px` (`rounded-md`) for buttons, inputs, tabs, chips, and badges; `8px` (`rounded-lg`) for cards, tables, popovers, and dialogs. Never use `rounded-full` on buttons/tabs/inputs/badges or `rounded-2xl`/`rounded-3xl`. Use solid surfaces with `1px solid` borders — no `backdrop-blur`, dot-matrix patterns, or decorative watermarks.
- **Shadows & Motion:** Max `0 2px 8px rgba(0,0,0,0.08)` (`.shadow-popover`) on menus/modals. Transitions are `150ms` color/opacity only — no `animate-in`, scale, or hover translate transforms.
- **Layout:** No marketing hero sections inside the app, no nested cards, underline tabs (`border-b-2`) instead of pill segments, and no invented `$0.00` or placeholder metrics.

