import { useCallback, useEffect, useState } from 'react';
import { supabase, type Customer, type Transaction, type CustomerWithBalance } from './supabase';

function computeBalances(
  customers: Customer[],
  transactions: Transaction[],
): CustomerWithBalance[] {
  return customers.map((c) => {
    const txns = transactions.filter((t) => t.customer_id === c.id);
    const total_udhar = txns
      .filter((t) => t.type === 'udhar')
      .reduce((s, t) => s + Number(t.amount), 0);
    const total_jama = txns
      .filter((t) => t.type === 'jama')
      .reduce((s, t) => s + Number(t.amount), 0);
    const lastUdhar = txns
      .filter((t) => t.type === 'udhar')
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return {
      ...c,
      total_udhar,
      total_jama,
      balance: total_udhar - total_jama,
      last_udhar_at: lastUdhar ? lastUdhar.created_at : null,
    };
  });
}

export function useLedger() {
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [custRes, txnRes] = await Promise.all([
      supabase.from('customers').select('*').order('name', { ascending: true }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
    ]);
    if (custRes.error) {
      setError(custRes.error.message);
      setLoading(false);
      return;
    }
    if (txnRes.error) {
      setError(txnRes.error.message);
      setLoading(false);
      return;
    }
    const custs = (custRes.data ?? []) as Customer[];
    const txns = (txnRes.data ?? []) as Transaction[];
    setTransactions(txns);
    setCustomers(computeBalances(custs, txns));
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const findCustomerByName = useCallback(
    (name: string): Customer | undefined => {
      const target = name.trim().toLowerCase();
      // Exact case-insensitive match on the base customers (without balance extras).
      const match = customers.find((c) => c.name.trim().toLowerCase() === target);
      return match;
    },
    [customers],
  );

  const addTransaction = useCallback(
    async (args: {
      name: string;
      amount: number;
      type: 'udhar' | 'jama';
      note?: string | null;
      rawText?: string | null;
    }): Promise<{ error: string | null }> => {
      const name = args.name.trim();
      if (!name) return { error: 'Customer name is required.' };
      if (!(args.amount > 0)) return { error: 'Amount must be greater than zero.' };

      // Find or create customer (case-insensitive).
      const existing = customers.find(
        (c) => c.name.trim().toLowerCase() === name.toLowerCase(),
      );

      let customerId: string;
      if (existing) {
        customerId = existing.id;
      } else {
        const { data, error: insertErr } = await supabase
          .from('customers')
          .insert({ name })
          .select('id')
          .single();
        if (insertErr) return { error: insertErr.message };
        customerId = data.id;
      }

      const { error: txnErr } = await supabase.from('transactions').insert({
        customer_id: customerId,
        type: args.type,
        amount: args.amount,
        note: args.note ?? null,
        raw_text: args.rawText ?? null,
      });
      if (txnErr) return { error: txnErr.message };

      await refresh();
      return { error: null };
    },
    [customers, refresh],
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      const { error: delErr } = await supabase.from('transactions').delete().eq('id', id);
      if (delErr) return { error: delErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  const deleteCustomer = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      const { error: delErr } = await supabase.from('customers').delete().eq('id', id);
      if (delErr) return { error: delErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  return {
    customers,
    transactions,
    loading,
    error,
    refresh,
    addTransaction,
    deleteTransaction,
    deleteCustomer,
    findCustomerByName,
  };
}
