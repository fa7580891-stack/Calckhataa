# Project memory

## Product intent & audience

- Customer ledger app for tracking credit/sale transactions (e.g. cartons of goods: glucose, isabol, all out).
- Users enter transaction lists in a receipt-like text format: `quantity unit item price` (e.g. `10 carton glucose 24288`) and expect line-by-line history display.
- Auth-gated: PIN screen guards the dashboard; currency is rupees (₹), Indian formatting (e.g. 1,03,678) implied.

## Brand personality & voice

- Practical, trustworthy ledger tool; straightforward UI copy (see `.bolt/prompt` for global quality bar).

## Visual design & UX direction

- Transaction history must render as a receipt-style list: each item/quantity/price on its own line, with a clear total — never a squashed paragraph.
- Multi-line textarea for entering/pasting list-format entries (not single-line input).
- Confirmation view supports per-row deletion with live total recalculation.
- PIN screen: numeric keypad, create/confirm 4-digit PIN flow, "Forgot PIN?" reset option; PIN stored on device only, data untouched on reset.

## Decisions, constraints & rationale

- Parser rule: only sum the LAST number on each line (the price); ignore quantities/unit counts appearing before item names (qty:10/7/5 excluded; 24,288 + 35,390 + 44,000 = 1,03,678).
- Built fresh (in React/Tailwind/Vite per `.bolt/prompt`) rather than inherited.
- Fixed `isFinal` type declaration placement; removed a scratch file; build passes.

## Open questions & assumptions

- Assumed prices are always the last number per line — formats deviating from `qty unit item price` may misparse.
- Assumed PIN reset should never touch saved ledger data.
- Unverified: whether users need editing of saved entries or export of the ledger.