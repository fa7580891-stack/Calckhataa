/*
# Create ledger schema for voice-first shopkeeper udhar app

1. New Tables
- `customers`
  - `id` (uuid, primary key)
  - `name` (text, not null) — customer name, e.g. "Raju"
  - `note` (text, nullable) — optional note about the customer
  - `created_at` (timestamptz, default now())
- `transactions`
  - `id` (uuid, primary key)
  - `customer_id` (uuid, foreign key -> customers.id ON DELETE CASCADE)
  - `type` (text, not null) — 'udhar' (credit given) or 'jama' (payment received)
  - `amount` (numeric(12,2), not null) — amount in rupees, always positive
  - `raw_text` (text, nullable) — the original voice/typed sentence
  - `note` (text, nullable) — parsed item details, e.g. "1 kg aata"
  - `created_at` (timestamptz, default now()) — used for 15-day pending reminder logic

2. Security
- This is a single-tenant app with no sign-in screen, so all policies target
  `anon, authenticated` and use `USING (true)` / `WITH CHECK (true)` because the
  data is intentionally shared/public on this device.
- RLS enabled on both tables.
- Full CRUD granted to `anon, authenticated` on both tables.

3. Notes
- Balance is computed as: SUM(udhar amounts) - SUM(jama amounts) per customer.
- The 15-day reminder compares `created_at` of the latest udhar transaction to now().
- Amounts are stored as positive numbers; the `type` column determines sign.
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON customers TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_customers" ON customers;
CREATE POLICY "anon_select_customers"
ON customers FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_customers" ON customers;
CREATE POLICY "anon_insert_customers"
ON customers FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_customers" ON customers;
CREATE POLICY "anon_update_customers"
ON customers FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_customers" ON customers;
CREATE POLICY "anon_delete_customers"
ON customers FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('udhar', 'jama')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  raw_text text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_transactions" ON transactions;
CREATE POLICY "anon_select_transactions"
ON transactions FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_transactions" ON transactions;
CREATE POLICY "anon_insert_transactions"
ON transactions FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_transactions" ON transactions;
CREATE POLICY "anon_update_transactions"
ON transactions FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_transactions" ON transactions;
CREATE POLICY "anon_delete_transactions"
ON transactions FOR DELETE
TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_transactions_customer_id ON transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customers_name_lower ON customers (lower(name));
