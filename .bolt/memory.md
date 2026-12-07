# Project memory

## Product intent & audience

- Customer ledger app for tracking credit/sale transactions (e.g. cartons of goods: glucose, isabol, all out).
- Users enter transaction lists in a receipt-like text format: `quantity unit item price` (e.g. `10 carton glucose 24288`) and expect line-by-line history display.
- Auth-gated: PIN screen guards the dashboard; currency is rupees (₹), Indian formatting (e.g. 1,03,678) implied.

## Brand personality & voice

- Practical, trustworthy ledger tool; straightforward UI copy (see `.bolt/prompt` for global quality bar).

## Visual design & UX direction

- Transaction history must render as a strict receipt-style list: each entry line becomes its own row — item text ("10 carton glucose") on one side, price ("24,288") aligned on the other, one line per row, never a squashed paragraph.
- Do not use the input's placeholder text as example data anywhere in the UI.
- Non-list free-text notes render as normal paragraphs (only list-format entries get receipt rows).
- Header includes a Settings gear icon (lucide-react) in the top-right corner, opening a settings panel with immediate PIN lock and PIN reset.
- Multi-line textarea for entering/pasting list-format entries (not single-line input).
- Confirmation view supports per-row deletion with live total recalculation.
- PIN screen: numeric keypad, create/confirm 4-digit PIN flow, "Forgot PIN?" reset option; PIN stored on device only.

## Decisions, constraints & rationale

- Parser rule: only sum the LAST number on each line (the price); ignore quantities/unit counts appearing before item names (24,288 + 35,390 + 44,000 = 1,03,678). Calculation logic confirmed correct — do not modify it.
- Receipt rendering applies only to newly saved list-format entries; legacy entries saved before the fix display as plain text.
- Settings panel lock action triggers the PIN screen immediately; PIN reset never touches ledger data.
- Fixed `isFinal` type declaration placement; build passes.

## Open questions & assumptions

- Assumed prices are always the last number per line — formats deviating from `qty unit item price` may misparse.
- Assumed PIN reset should never touch saved ledger data.
- Unverified: whether users need editing of saved entries, export of the ledger, or migration/backfill of legacy plain-text entries into receipt rows.