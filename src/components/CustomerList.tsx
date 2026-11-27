import { useMemo, useState } from 'react';
import { Search, ArrowUpRight, ArrowDownLeft, Bell, ChevronRight, Users } from 'lucide-react';
import type { CustomerWithBalance } from '@/lib/supabase';
import { formatRupees, relativeTime, daysSince } from '@/lib/format';

type Props = {
  customers: CustomerWithBalance[];
  onSelect: (c: CustomerWithBalance) => void;
  onRemind: (c: CustomerWithBalance) => void;
};

export function CustomerList({ customers, onSelect, onRemind }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending'>('all');

  const filtered = useMemo(() => {
    let list = customers;
    if (filter === 'pending') list = list.filter((c) => c.balance > 0);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => b.balance - a.balance);
  }, [customers, query, filter]);

  return (
    <div className="rounded-3xl bg-white border border-emerald-100 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-emerald-50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-emerald-900 tracking-wide uppercase flex items-center gap-2">
            <Users size={16} /> Customers
          </h2>
          <div className="flex bg-emerald-50 rounded-lg p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={
                filter === 'all'
                  ? 'bg-white text-emerald-900 rounded-md px-3 py-1 shadow-sm'
                  : 'text-emerald-700 px-3 py-1'
              }
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={
                filter === 'pending'
                  ? 'bg-white text-emerald-900 rounded-md px-3 py-1 shadow-sm'
                  : 'text-emerald-700 px-3 py-1'
              }
            >
              Pending
            </button>
          </div>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer name…"
            className="w-full rounded-xl border border-emerald-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-gray-400 text-sm">
          {customers.length === 0
            ? 'No customers yet. Use the mic to record your first udhar entry.'
            : 'No customers match your search.'}
        </div>
      ) : (
        <ul className="divide-y divide-emerald-50">
          {filtered.map((c) => {
            const overdue =
              c.balance > 0 && c.last_udhar_at && daysSince(c.last_udhar_at) > 15;
            return (
              <li key={c.id}>
                <div className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-emerald-50/50 transition-colors">
                  <button
                    type="button"
                    onClick={() => onSelect(c)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <div
                      className={[
                        'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm',
                        c.balance > 0
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700',
                      ].join(' ')}
                    >
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate">{c.name}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        {c.balance > 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-rose-600">
                            <ArrowUpRight size={12} /> {formatRupees(c.balance)} pending
                          </span>
                        ) : c.balance < 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-amber-600">
                            <ArrowDownLeft size={12} /> {formatRupees(Math.abs(c.balance))} advance
                          </span>
                        ) : (
                          <span className="text-emerald-600">Settled</span>
                        )}
                        {c.last_udhar_at ? (
                          <span className="text-gray-400">· {relativeTime(c.last_udhar_at)}</span>
                        ) : null}
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-gray-300 flex-shrink-0" />
                  </button>
                  {overdue ? (
                    <button
                      type="button"
                      onClick={() => onRemind(c)}
                      className="flex-shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-1.5 hover:bg-amber-200 transition-colors animate-pulse"
                    >
                      <Bell size={12} /> Remind
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
