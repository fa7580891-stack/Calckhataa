import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
  },
});

export type Customer = {
  id: string;
  name: string;
  note: string | null;
  created_at: string;
};

export type TransactionType = 'udhar' | 'jama';

export type Transaction = {
  id: string;
  customer_id: string;
  type: TransactionType;
  amount: number;
  raw_text: string | null;
  note: string | null;
  created_at: string;
};

export type CustomerWithBalance = Customer & {
  total_udhar: number;
  total_jama: number;
  balance: number;
  last_udhar_at: string | null;
};
