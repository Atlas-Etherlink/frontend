# Atlas — Frontend Application

Non-custodial Earn application for **Tezos X**. The current MVP targets Morpho Vault V1.1 on the Tezos X EVM interface (Etherlink, chain ID 42793).

## Tech Stack

- **Framework**: Next.js 16.3 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS
- **Wallet & Onchain**: Privy + Wagmi + Viem
- **Async State**: TanStack Query
- **Validation**: Zod
- **Testing**: Vitest, Testing Library, Playwright

## Development

```bash
# Install dependencies
pnpm install

# Run dev server
pnpm dev

# Run typecheck & tests
pnpm typecheck
pnpm test
pnpm build
```

## Security Notice

Atlas is a non-custodial interface. Users hold ERC-4626 vault shares directly in their wallets.
