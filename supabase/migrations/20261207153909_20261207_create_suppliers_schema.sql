/*
# Create suppliers schema for supplier ledger (hisaab)

1. New Tables
- suppliers
  - id (uuid, primary key, default gen_random_uuid())
  - name (text, not null) — supplier business/person name
  - phone (text, nullable) — mobile number
  - address_flat (text, nullable) — flat / building / street
  - address_area (text, nullable) — area / locality
  - address_city (text, nullable)
  - address_state (text, nullable)
  - address_pincode (text, nullable)
  - created_at (timestamptz, default now())
- supplier_transactions
  - id (uuid, primary key, default gen_random_uuid())
  - supplier_id (uuid, foreign key -> suppliers.id ON DELETE CASCADE)
  - type (text, not null) — 'gave' (payment made to supplier) or 'got' (maal/credit received)
  - amount (numeric(12,2), not null, always positive)
  - note (text, nullable) — item details, e.g. "500 nebulizers"
  - created_at (timestamptz, default now())

2. Security
- Single-tenant app, no sign-in: RLS enabled, policies target anon, authenticated
  with USING/WITH CHECK (true), matching the existing customers/transactions tables.
- Full CRUD granted to anon + authenticated.

3. Notes
- Balance = SUM(got) - SUM(gave). Positive means "You will give" (payable),
  negative means "You will get" (receivable).
*/

CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  address_flat text,
  address_area text,
  address_city text,
  address_state text,
  address_pincode text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON suppliers TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_suppliers" ON suppliers;
CREATE POLICY "anon_select_suppliers" ON suppliers FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_suppliers" ON suppliers;
CREATE POLICY "anon_insert_suppliers" ON suppliers FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_suppliers" ON suppliers;
CREATE POLICY "anon_update_suppliers" ON suppliers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_suppliers" ON suppliers;
CREATE POLICY "anon_delete_suppliers" ON suppliers FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS supplier_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('gave', 'got')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE supplier_transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON supplier_transactions TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_supplier_transactions" ON supplier_transactions;
CREATE POLICY "anon_select_supplier_transactions" ON supplier_transactions FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_supplier_transactions" ON supplier_transactions;
CREATE POLICY "anon_insert_supplier_transactions" ON supplier_transactions FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_supplier_transactions" ON supplier_transactions;
CREATE POLICY "anon_update_supplier_transactions" ON supplier_transactions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_supplier_transactions" ON supplier_transactions;
CREATE POLICY "anon_delete_supplier_transactions" ON supplier_transactions FOR DELETE TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_supplier_transactions_supplier_id ON supplier_transactions(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_transactions_created_at ON supplier_transactions(created_at DESC);
