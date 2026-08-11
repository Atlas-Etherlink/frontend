# UI Context

## Design Direction

Use Tenor Finance's markets experience as inspiration for dense, credible financial information and fast comparison, but do not copy its branding, layout, assets, or exact styling. The product should feel calm, precise, transparent, and native to Etherlink.

The interface is dark-first, desktop-efficient, mobile-capable, and focused on three questions:

1. What can I earn?
2. What risks and constraints create that return?
3. What exactly will happen when I sign?

## Experience Principles

- Put the underlying asset, net APY, liquidity, and risk tier above decorative content.
- Reveal advanced strategy details progressively without hiding material risks.
- Display addresses wherever identity matters; names and symbols are not proof.
- Separate native yield, external rewards, and fees visually and semantically.
- Make wrong-network, unavailable-data, paused, capped, and low-liquidity states impossible to miss.
- Use plain financial language; avoid hype such as â€œsafe,â€ â€œguaranteed,â€ or â€œrisk-free.â€
- Keep transaction controls stable while values refresh; never move the primary button unexpectedly.

## Information Architecture

### Primary Navigation

- **Markets** â€” discover and compare approved vaults
- **Portfolio** â€” connected-wallet positions, earnings, and rewards
- **Learn** â€” ERC-4626 mechanics, yield, fees, rewards, and risks
- **More** â€” documentation, terms, disclaimer, and contract addresses
- Network selector and wallet control remain visible in the application header

Do not show **Advanced Strategies / Atlas** until that product has separate approved scope and risk content.

### Markets Page

Desktop uses a compact table; mobile uses stacked cards with the same core information.

| Column      | Content                                                    |
| ----------- | ---------------------------------------------------------- |
| Vault       | Asset icon, vault name, symbol, curator, shortened address |
| Net APY     | Primary comparison value; label variable                   |
| Base APY    | Native yield after applicable vault fees                   |
| Rewards     | Reward token icons, APR, and expiry indicator              |
| TVL         | Current total assets and USD estimate                      |
| Liquidity   | Immediately withdrawable amount and percentage             |
| Risk        | Reviewed tier with tooltip and link to methodology         |
| My position | Current connected-wallet value or em dash                  |
| Action      | `Deposit`, `Manage`, or disabled state with reason         |

Controls:

- search by vault, asset, curator, or address
- filters for asset, risk tier, curator, rewards, and owned positions
- sorting for net APY, TVL, liquidity, and position
- visible result count and active-filter reset

### Vault Detail Page

Desktop uses a two-column layout:

- **Main column:** identity, key metrics, performance, overview, strategy, allocations, risks, rewards, and activity
- **Action rail:** sticky deposit/withdraw card

Mobile places the action card after key metrics and before detailed tabs. Do not use a permanently fixed bottom panel that obscures risk information.

Tabs or anchored sections:

- Overview
- Strategy
- Allocations
- Risk
- Rewards
- Activity

Always show:

- vault version and contract address
- underlying token and address
- curator, owner, allocator, guardian, and timelock when applicable
- fees, queues, caps, pending changes, and available liquidity
- allocated markets, collateral, oracle, LLTV, utilization, and bad-debt indicators
- variable APY and withdrawal-liquidity warnings

### Portfolio Page

- Total current vault value
- Estimated net earnings with calculation note
- Claimable external rewards shown separately
- Position table with shares, underlying value, net APY, liquidity, and action
- Empty state linking to approved markets
- No portfolio USD total when required prices are unavailable; show partial-data status instead

## Transaction Card

Use a single card with `Deposit` and `Withdraw` modes.

### Deposit Mode

1. Underlying asset selector, locked to the vault asset for MVP
2. Wallet balance and `Max`
3. Amount input
4. Expected vault shares from `previewDeposit`
5. Current net APY, fee summary, and liquidity note
6. Gas estimate where available
7. Required acknowledgement on first Morpho interaction
8. State-aware action button

Button states:

- `Connect wallet`
- `Switch to Etherlink`
- `Acknowledge risks`
- `Enter an amount`
- `Insufficient balance`
- `Approve USDC` or relevant asset
- `Confirming approvalâ€¦`
- `Deposit`
- `Confirm in walletâ€¦`
- `Transaction pendingâ€¦`
- `Deposit complete`
- `Deposit unavailable` with visible reason

### Withdraw Mode

- Toggle between asset amount and share amount if useful
- Show share balance, estimated assets, and available liquidity
- Provide `Max` / `Redeem all`
- Explain when requested assets exceed current liquidity
- Full exit must clearly state that all shares will be redeemed

### Future Swap Deposit

When enabled later, add input-token selection and show:

- route and venue
- quoted vault asset output
- minimum vault assets
- expected and minimum shares
- price impact, slippage tolerance, deadline, fees, and gas
- route-expired state requiring a refresh

Never disguise a bridge as a swap or a direct vault deposit.

## Visual System

### Color Tokens

Use semantic tokens rather than hardcoded component colors. Initial direction:

| Token              | Purpose                                            |
| ------------------ | -------------------------------------------------- |
| `--background`     | Near-black blue application canvas                 |
| `--surface-1`      | Primary cards and table surfaces                   |
| `--surface-2`      | Inputs, nested panels, and hover states            |
| `--border`         | Quiet structural separation                        |
| `--text-primary`   | High-contrast headings and values                  |
| `--text-secondary` | Labels and supporting content                      |
| `--accent`         | Etherlink-inspired blue/teal primary action        |
| `--positive`       | Confirmed positive state and yield context         |
| `--warning`        | Liquidity, pending-change, and medium-risk notices |
| `--danger`         | Reverts, high risk, loss, and destructive action   |
| `--info`           | Neutral protocol and educational notices           |

Positive yield must not imply safety. Risk tiers need text labels and icons in addition to color.

### Typography

- Use a clean sans-serif family with tabular numerals for financial values.
- Page title: 28â€“36 px desktop, 24â€“30 px mobile.
- Section title: 18â€“24 px.
- Body: 14â€“16 px.
- Table and metadata labels: 12â€“14 px, never below 12 px.
- Addresses and transaction hashes may use a compact monospace face.
- APY and position values use tabular figures and consistent decimal alignment.

### Spacing and Shape

- Base spacing unit: 4 px.
- Common gaps: 8, 12, 16, 24, and 32 px.
- Card padding: 16â€“24 px.
- Inputs and primary buttons: at least 44 px high.
- Radius scale: 8 px inputs, 12 px cards, 16 px major panels.
- Borders are subtle and functional; avoid heavy glow and excessive glass effects.
- Use shadows sparingly in the dark theme.

## Components

Core reusable components:

- `AppHeader`
- `NetworkBadge`
- `WalletButton`
- `MarketTable` and `MarketCard`
- `VaultIdentity`
- `MetricCard`
- `ApyBreakdown`
- `LiquidityMeter`
- `RiskBadge` and `RiskNotice`
- `AddressLink`
- `AllocationTable`
- `TransactionCard`
- `AmountInput`
- `ApprovalStep`
- `TransactionProgress`
- `DataFreshness`
- `EmptyState`, `ErrorState`, and `Skeleton`
- `MorphoAttribution`

Components receive normalized typed data. They must not issue protocol writes directly.

## Data Formatting

- Token amounts: adaptive precision, with exact value available on hover or expansion.
- Fiat values: currency symbol and locale formatting; mark unavailable prices explicitly.
- APY/APR: normally two decimals; use `<0.01%` for small non-zero values.
- Large values: compact display (`$1.24M`) with exact accessible label.
- Addresses: `0x1234â€¦abcd`, with copy and explorer actions.
- Time: show relative freshness plus exact timestamp in a tooltip.
- Missing values: `Unavailable`, not `0`, unless zero is confirmed.
- Estimated values use `â‰ˆ` or an `Estimated` label.

## Feedback and Error States

- Skeletons preserve layout while initial data loads.
- Stale data remains visible only with a clear freshness warning and disabled unsafe actions.
- Inline errors appear next to the field or action they block.
- Toasts summarize events but do not contain the only copy of important information.
- Pending transactions remain visible across navigation when practical.
- Confirmed transactions show received shares/assets and an explorer link.
- Rejected wallet requests are neutral, not treated as protocol failures.
- Reverts show an actionable explanation when known and never imply funds were deposited.

## Risk and Legal UX

- Include â€œPowered by Morphoâ€ in the footer or protocol action area.
- Before the first Morpho transaction, present the required app terms and Morpho disclaimer acknowledgement.
- Put material vault and swap risks close to the action, not only on a separate legal page.
- Do not pre-check legal or risk acknowledgement boxes.
- Clearly label rewards as incentives that can change or expire.
- Clearly label APY as variable and withdrawals as dependent on available liquidity.

## Accessibility

- Target WCAG 2.1 AA contrast.
- All actions must be keyboard reachable with visible focus.
- Use proper table headers and provide a mobile card alternative.
- Announce transaction-state changes through an ARIA live region without excessive repetition.
- Inputs require persistent labels, not placeholder-only labels.
- Charts need textual summaries and accessible values.
- Icons require labels unless purely decorative.
- Respect `prefers-reduced-motion`.

## Responsive Behavior

- **Mobile (<768 px):** market cards, single-column detail, full-width action card, compact navigation.
- **Tablet (768â€“1199 px):** reduced table columns or horizontal containment; no clipped critical values.
- **Desktop (â‰¥1200 px):** full market table and two-column vault detail with sticky action rail.
- Test at 320 px width and with 200% browser zoom.

## Content Tone

- Concise, factual, and calm.
- Prefer â€œEstimated net APYâ€ over â€œEarn up to.â€
- Prefer â€œAvailable liquidity is currently lowâ€ over vague warning language.
- Prefer â€œTransaction reverted; no deposit was completedâ€ over â€œSomething went wrong.â€
- Explain protocol concepts in one sentence, with links to deeper education.

## UI Acceptance Checklist

- Market comparison works without connecting a wallet.
- Chain and wallet state are always visible before a transaction.
- Core metrics are readable without opening tooltips.
- Risk and liquidity are as prominent as APY.
- Every disabled action explains why.
- Loading, empty, partial-data, stale, error, pending, success, and rejected states exist.
- Desktop and mobile preserve the same financial meaning.
- The product is recognizably original and does not copy Tenor assets or branding.
