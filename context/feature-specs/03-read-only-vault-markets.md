# Task 03 - Read-only vault markets

## Goal

Display the backend `GET /v1/vaults` catalog in a sticky-header markets screen.

## Scope

- Read the versioned `atlas.vaults.v1` API through a Zod-validated client.
- Show vault identity, underlying asset, variable native APY, TVL, available
  liquidity, vault version, and review-only status.
- Add asset filters, search, loading, empty, and retryable unavailable states.
- Keep the existing navigation sticky.
- Do not add a deposit, bridge, approval, wallet write, risk tier, or rewards
  claim flow.

## Acceptance criteria

- The screen is usable without a wallet.
- Missing values render as `Unavailable`, never zero.
- The API policy notice is visible whenever results load.
- The layout is horizontally contained on smaller screens and preserves semantic
  table headers.
- A visual snapshot is stored under `context/snapshots/`.

## Data contract

- Endpoint: `http://127.0.0.1:8001/v1/vaults`
- Schema: `atlas.vaults.v1`
- API base URL override: `NEXT_PUBLIC_ATLAS_API_URL`
