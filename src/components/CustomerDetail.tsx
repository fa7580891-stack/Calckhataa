import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  Bell,
  Phone,
  MessageCircle,
  X,
} from 'lucide-react';
import type { CustomerWithBalance, Transaction } from '@/lib/supabase';
import { parseReceiptLine } from '@/lib/parseTransaction';
import { formatRupees, formatDate, formatTime, daysSince } from '@/lib/format';

type Props = {
  customer: CustomerWithBalance;
  transactions: Transaction[];
  onClose: () => void;
  onDeleteTransaction: (id: string) => Promise<{ error: string | null }>;
  onDeleteCustomer: (id: string) => Promise<{ error: string | null }>;
};

export function CustomerDetail({
  customer,
  transactions,
  onClose,
  onDeleteTransaction,
  onDeleteCustomer,
}: Props) {
  const [showRemind, setShowRemind] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const custTxns = useMemo(
    () =>
      transactions
        .filter((t) => t.customer_id === customer.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [transactions, customer.id],
  );

  const overdue =
    customer.balance > 0 &&
    customer.last_udhar_at &&
    daysSince(customer.last_udhar_at) > 15;

  const reminderMessage = useMemo(() => {
    const name = customer.name;
    const amt = formatRupees(customer.balance);
    return `Namaste ${name}, aapke ${amt} udhar pending hain. Kripya jald chukta karein. - Dhanyavad`;
  }, [customer.name, customer.balance]);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    const res = await onDeleteCustomer(customer.id);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    onClose();
  };

  const handleDeleteTxn = async (id: string) => {
    setBusy(true);
    setError(null);
    const res = await onDeleteTransaction(id);
    setBusy(false);
    if (res.error) setError(res.error);
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex sm:items-center sm:justify-center">
      <div className="bg-white w-full sm:max-w-lg sm:rounded-3xl h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-br from-emerald-600 to-emerald-700 text-white px-5 py-4 sm:rounded-t-3xl">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-sm font-medium text-emerald-50 hover:text-white"
            >
              <ArrowLeft size={18} /> Back
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-emerald-50 hover:text-white"
              aria-label="Delete customer"
            >
              <Trash2 size={18} />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center font-semibold text-lg">
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold">{customer.name}</h2>
              <p className="text-emerald-100 text-xs">
                {custTxns.length} transaction{custTxns.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Summary cards */}
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-3 gap-2 mb-4">
            <SummaryCard label="Total Udhar" value={formatRupees(customer.total_udhar)} tone="rose" />
            <SummaryCard label="Total Paid" value={formatRupees(customer.total_jama)} tone="emerald" />
            <SummaryCard
              label="Remaining"
              value={formatRupees(Math.abs(customer.balance))}
              tone={customer.balance > 0 ? 'amber' : 'emerald'}
              sub={customer.balance > 0 ? 'pending' : customer.balance < 0 ? 'advance' : 'settled'}
            />
          </div>

          {overdue ? (
            <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-amber-600" />
                <p className="text-sm text-amber-800">
                  Pending for {customer.last_udhar_at ? daysSince(customer.last_udhar_at) : 0} days.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRemind(true)}
                className="rounded-full bg-amber-500 text-white text-sm font-medium px-3 py-1.5 hover:bg-amber-600"
              >
                Remind
              </button>
            </div>
          ) : null}

          <h3 className="text-sm font-semibold text-gray-900 mb-2">Transaction History</h3>
          {custTxns.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No transactions yet.</p>
          ) : (
            <ul className="space-y-2">
              {custTxns.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 hover:bg-gray-50"
                >
                  <div
                    className={[
                      'flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center',
                      t.type === 'udhar' ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600',
                    ].join(' ')}
                  >
                    {t.type === 'udhar' ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {t.type === 'udhar' ? 'Udhar' : 'Payment'} · {formatRupees(Number(t.amount))}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDate(t.created_at)} · {formatTime(t.created_at)}
                    </p>
                    {t.note ? <ReceiptNote note={t.note} /> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTxn(t.id)}
                    disabled={busy}
                    className="text-gray-300 hover:text-rose-500"
                    aria-label="Delete transaction"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error ? (
            <p className="mt-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          ) : null}
        </div>

        {/* Remind modal */}
        {showRemind ? (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">Send Reminder</h3>
                <button type="button" onClick={() => setShowRemind(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm text-gray-600 mb-4 rounded-xl bg-gray-50 p-3">
                {reminderMessage}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`sms:?body=${encodeURIComponent(reminderMessage)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white py-2.5 text-sm font-medium hover:bg-emerald-700"
                >
                  <MessageCircle size={16} /> SMS
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(reminderMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 py-2.5 text-sm font-medium hover:bg-emerald-100"
                >
                  <Phone size={16} /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        ) : null}

        {/* Delete confirm */}
        {confirmDelete ? (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-5">
              <h3 className="font-semibold text-gray-900 mb-2">Delete {customer.name}?</h3>
              <p className="text-sm text-gray-600 mb-4">
                This will remove the customer and all {custTxns.length} transactions. This cannot be undone.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={busy}
                  className="flex-1 rounded-xl bg-rose-600 text-white py-2.5 text-sm font-medium hover:bg-rose-700 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// Renders a saved entry strictly line-by-line, like a receipt:
// each "10 carton glucose 24288" line becomes one row with the item left
// and the price right. Non-receipt notes fall back to plain text lines.
function ReceiptNote({ note }: { note: string }) {
  const rows = note
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => ({ line: l, parsed: parseReceiptLine(l) }));

  if (!rows.some((r) => r.parsed)) {
    return <p className="mt-1 text-sm text-gray-800 whitespace-pre-line leading-relaxed">{note}</p>;
  }

  return (
    <div className="mt-1 rounded-lg border border-emerald-100 overflow-hidden">
      {rows.map(({ line, parsed }, i) =>
        parsed ? (
          <div
            key={i}
            className="flex items-baseline gap-2 px-3 py-1.5 text-sm bg-white"
          >
            <span className="flex-1 min-w-0 text-gray-900">
              {parsed.quantity !== null ? (
                <span className="text-gray-500">{parsed.quantity} × </span>
              ) : null}
              {parsed.item}
            </span>
            <span className="font-semibold text-gray-900 tabular-nums text-right">
              {formatRupees(parsed.price)}
            </span>
          </div>
        ) : (
          <div key={i} className="px-3 py-1.5 text-sm text-gray-500 bg-gray-50">
            {line}
          </div>
        ),
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
  sub,
}: {
  label: string;
  value: string;
  tone: 'rose' | 'emerald' | 'amber';
  sub?: string;
}) {
  const tones: Record<string, string> = {
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
  };
  return (
    <div className={`rounded-xl border p-3 ${tones[tone]}`}>
      <p className="text-[10px] uppercase tracking-wide opacity-70 font-medium">{label}</p>
      <p className="text-lg font-bold mt-0.5 leading-tight">{value}</p>
      {sub ? <p className="text-[10px] opacity-70">{sub}</p> : null}
    </div>
  );
}
