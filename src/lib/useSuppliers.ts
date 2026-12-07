import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export type Supplier = {
  id: string;
  name: string;
  phone: string | null;
  address_flat: string | null;
  address_area: string | null;
  address_city: string | null;
  address_state: string | null;
  address_pincode: string | null;
  created_at: string;
};

export type SupplierEntryType = 'gave' | 'got';

export type SupplierTransaction = {
  id: string;
  supplier_id: string;
  type: SupplierEntryType;
  amount: number;
  note: string | null;
  created_at: string;
};

export type SupplierWithBalance = Supplier & {
  total_gave: number;
  total_got: number;
  // positive = you will give (payable), negative = you will get (receivable)
  balance: number;
};

function computeBalances(
  suppliers: Supplier[],
  txns: SupplierTransaction[],
): SupplierWithBalance[] {
  return suppliers.map((s) => {
    const own = txns.filter((t) => t.supplier_id === s.id);
    const total_gave = own
      .filter((t) => t.type === 'gave')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const total_got = own
      .filter((t) => t.type === 'got')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return { ...s, total_gave, total_got, balance: total_got - total_gave };
  });
}

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<SupplierWithBalance[]>([]);
  const [transactions, setTransactions] = useState<SupplierTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [supRes, txnRes] = await Promise.all([
      supabase.from('suppliers').select('*').order('name', { ascending: true }),
      supabase
        .from('supplier_transactions')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);
    if (supRes.error) {
      setError(supRes.error.message);
      setLoading(false);
      return;
    }
    if (txnRes.error) {
      setError(txnRes.error.message);
      setLoading(false);
      return;
    }
    setSuppliers(computeBalances((supRes.data ?? []) as Supplier[], (txnRes.data ?? []) as SupplierTransaction[]));
    setTransactions((txnRes.data ?? []) as SupplierTransaction[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addSupplier = useCallback(
    async (args: {
      name: string;
      phone?: string | null;
      address_flat?: string | null;
      address_area?: string | null;
      address_city?: string | null;
      address_state?: string | null;
      address_pincode?: string | null;
    }): Promise<{ error: string | null }> => {
      const name = args.name.trim();
      if (!name) return { error: 'Supplier name is required.' };
      const { error: insErr } = await supabase.from('suppliers').insert({
        name,
        phone: args.phone?.trim() || null,
        address_flat: args.address_flat?.trim() || null,
        address_area: args.address_area?.trim() || null,
        address_city: args.address_city?.trim() || null,
        address_state: args.address_state?.trim() || null,
        address_pincode: args.address_pincode?.trim() || null,
      });
      if (insErr) return { error: insErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  const updateSupplier = useCallback(
    async (id: string, args: Partial<Omit<Supplier, 'id' | 'created_at'>>): Promise<{ error: string | null }> => {
      const { error: updErr } = await supabase.from('suppliers').update(args).eq('id', id);
      if (updErr) return { error: updErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  const deleteSupplier = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      const { error: delErr } = await supabase.from('suppliers').delete().eq('id', id);
      if (delErr) return { error: delErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  const addEntry = useCallback(
    async (args: {
      supplierId: string;
      type: SupplierEntryType;
      amount: number;
      note?: string | null;
    }): Promise<{ error: string | null }> => {
      if (!(args.amount > 0)) return { error: 'Amount must be greater than zero.' };
      const { error: insErr } = await supabase.from('supplier_transactions').insert({
        supplier_id: args.supplierId,
        type: args.type,
        amount: args.amount,
        note: args.note?.trim() || null,
      });
      if (insErr) return { error: insErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  const deleteEntry = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      const { error: delErr } = await supabase.from('supplier_transactions').delete().eq('id', id);
      if (delErr) return { error: delErr.message };
      await refresh();
      return { error: null };
    },
    [refresh],
  );

  return {
    suppliers,
    transactions,
    loading,
    error,
    refresh,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addEntry,
    deleteEntry,
  };
}
