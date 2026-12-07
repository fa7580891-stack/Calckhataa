# Project memory

## Product intent & audience

- Customer ledger app for tracking credit/sale transactions (e.g. cartons of goods: glucose, isabol, all out); currency ₹, Indian formatting (e.g. 1,03,678).
- Auth-gated: PIN screen guards the dashboard.
- Transactions entered as receipt-style text: `quantity unit item price` (e.g. `10 carton glucose 24288`), displayed line-by-line.
- New "Suppliers" section (Khatabook-style) with its own database tables: supplier list & profiles (name, mobile, full address: Flat/Building, Area, City, State, Pincode), per-supplier ledger ("Hisaab"), and PDF report/WhatsApp sharing.
- Supplier ledger semantics: "You will give" = payable, "You will get" = receivable; entries recorded as "YOU GAVE ₹" and "YOU GOT ₹".

## Brand personality & voice

- Practical, trustworthy business tool; straightforward UI copy (see `.bolt/prompt` for global quality bar).
- Supplier section uses a clean, professional blue-and-white business theme — deliberately distinct from the green customer side.

## Visual design & UX direction

- Customer transaction history: strict receipt-style rows — item text ("10 carton glucose") left, price ("24,288") right, one row per line, never a squashed paragraph. Non-list free-text notes render as normal paragraphs.
- Header has a Settings gear (lucide-react) top-right → panel with immediate PIN lock and PIN reset.
- Customer entries via multi-line textarea (paste-friendly); confirmation view supports per-row deletion with live total recalculation.
- PIN screen: numeric keypad, create/confirm 4-digit PIN, "Forgot PIN?" reset; PIN stored on device only.
- Supplier screens (blue/white theme): main screen has Customers/Suppliers tab switcher; supplier profile shows photo icon, name, phone, address; big balance card (red payable / green receivable); transaction history with Date, Time, Amount, running Balance; two big bottom action buttons — red "YOU GAVE ₹", green "YOU GOT ₹" — opening text-only forms (amount + small note, e.g. "500 nebulizers").
- Supplier "Report" button (PDF icon) generates a clean print-ready ledger PDF; WhatsApp share pre-fills balance summary.
- Hard rule: NO voice/mic input anywhere in the supplier section — text-only entry.

## Decisions, constraints & rationale

- Parser rule (customer ledger): only sum the LAST number per line (the price); ignore quantities/units before item names (24,288 + 35,390 + 44,000 = 1,03,678). Confirmed correct — do not modify.
- Receipt rendering applies only to newly saved list-format entries; legacy entries display as plain text.
- Settings panel lock triggers PIN screen immediately; PIN reset never touches ledger data.
- Supplier feature uses new Supabase tables following the existing single-tenant, no-auth pattern; customer ledger and its calculation logic untouched.
- Fixed `isFinal` type declaration placement; build passes.

## Open questions & assumptions

- Assumed prices are always the last number per line — formats deviating from `qty unit item price` may misparse.
- Assumed PIN reset should never touch saved ledger data.
- Unverified: whether users need editing of saved entries, ledger export beyond supplier PDFs, or migration/backfill of legacy plain-text entries into receipt rows.
- Unverified: whether supplier entries need deletion/editing, or whether PDF generation should include images/logos beyond text tables.