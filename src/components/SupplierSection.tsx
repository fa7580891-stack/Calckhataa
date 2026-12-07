import { useMemo, useState } from 'react';
import {
  Truck,
  Plus,
  X,
  UserRound,
  Phone,
  MapPin,
  FileText,
  Trash2,
  ArrowLeft,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import { useSuppliers, type SupplierWithBalance, type SupplierEntryType, type SupplierTransaction } from '@/lib/useSuppliers';
import { openSupplierReport } from '@/lib/supplierReport';
import { formatRupees, formatDate, formatTime } from '@/lib/format';

type AddSupplierFn = ReturnType<typeof useSuppliers>['addSupplier'];
type AddEntryFn = ReturnType<typeof useSuppliers>['addEntry'];
type DeleteEntryFn = ReturnType<typeof useSuppliers>['deleteEntry'];
type DeleteSupplierFn = ReturnType<typeof useSuppliers>['deleteSupplier'];

export function SupplierSection() {
  const sup = useSuppliers();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const selected = useMemo(
    () => sup.suppliers.find((s) => s.id === selectedId) ?? null,
    [sup.suppliers, selectedId],
  );

  if (selected) {
    return (
      <SupplierProfile
        supplier={selected}
        transactions={sup.transactions}
        onBack={() => setSelectedId(null)}
        onAddEntry={sup.addEntry}
        onDeleteEntry={sup.deleteEntry}
        onDeleteSupplier={sup.deleteSupplier}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Truck size={20} /> Suppliers
            </h2>
            <p className="text-blue-100 text-xs mt-0.5">Track maal and payments with your suppliers</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white text-blue-700 text-sm font-semibold px-3.5 py-2 hover:bg-blue-50 transition-colors"
          >
            <Plus size={16} /> Add Supplier
          </button>
        </div>
      </div>

      {sup.error ? (
        <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{sup.error}</p>
      ) : null}

      {sup.loading ? (
        <div className="rounded-3xl bg-white border border-blue-100 p-8 text-center text-slate-400 text-sm">
          Loading suppliers…
        </div>
      ) : sup.suppliers.length === 0 ? (
        <div className="rounded-3xl bg-white border border-blue-100 p-8 text-center text-slate-400 text-sm">
          No suppliers yet. Tap "Add Supplier" to start your hisaab.
        </div>
      ) : (
        <ul className="rounded-3xl bg-white border border-blue-100 shadow-sm overflow-hidden divide-y divide-blue-50">
          {sup.suppliers.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSelectedId(s.id)}
                className="w-full flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-blue-50/50 transition-colors text-left"
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold">
                  <UserRound size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">{s.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {s.phone ?? 'No phone'}
                    {s.address_city ? ` · ${s.address_city}` : ''}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  {s.balance > 0 ? (
                    <>
                      <p className="text-sm font-bold text-rose-600">{formatRupees(s.balance)}</p>
                      <p className="text-[10px] uppercase tracking-wide text-rose-400">You will give</p>
                    </>
                  ) : s.balance < 0 ? (
                    <>
                      <p className="text-sm font-bold text-emerald-600">{formatRupees(-s.balance)}</p>
                      <p className="text-[10px] uppercase tracking-wide text-emerald-500">You will get</p>
                    </>
                  ) : (
                    <p className="text-sm font-medium text-slate-400">Settled</p>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {showAdd ? <AddSupplierSheet onClose={() => setShowAdd(false)} onAdd={sup.addSupplier} /> : null}
    </div>
  );
}

function AddSupplierSheet({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: AddSupplierFn;
}) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    flat: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await onAdd({
      name: form.name,
      phone: form.phone,
      address_flat: form.flat,
      address_area: form.area,
      address_city: form.city,
      address_state: form.state,
      address_pincode: form.pincode,
    });
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex items-end sm:items-center sm:justify-center">
      <div className="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-gradient-to-br from-blue-600 to-blue-700 text-white px-5 py-4 sm:rounded-t-3xl flex items-center justify-between">
          <h2 className="font-bold flex items-center gap-2">
            <Truck size={18} /> Add Supplier
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-blue-100 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <Field label="Supplier Name" value={form.name} onChange={set('name')} placeholder="e.g. Sharma Medical Agency" required />
          <Field label="Mobile Number" value={form.phone} onChange={set('phone')} placeholder="e.g. 98765 43210" type="tel" />

          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 pt-1">Address</p>
          <Field label="Flat / Building / Street" value={form.flat} onChange={set('flat')} placeholder="e.g. Shop 12, Gandhi Market" />
          <Field label="Area / Locality" value={form.area} onChange={set('area')} placeholder="e.g. Sector 21" />
          <div className="grid grid-cols-2 gap-3">
            <Field label="City" value={form.city} onChange={set('city')} placeholder="e.g. Nashik" />
            <Field label="State" value={form.state} onChange={set('state')} placeholder="e.g. Maharashtra" />
          </div>
          <Field label="Pincode" value={form.pincode} onChange={set('pincode')} placeholder="e.g. 422001" inputMode="numeric" />

          {error ? <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p> : null}

          <button
            type="button"
            onClick={submit}
            disabled={busy || !form.name.trim()}
            className="w-full rounded-xl bg-blue-600 text-white py-3 font-semibold disabled:opacity-40 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} Save Supplier
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = 'text',
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  inputMode?: 'numeric' | 'tel' | 'text';
}) {
  return (
    <label className="block">
      <span className="text-xs text-slate-500 font-medium">
        {label} {required ? <span className="text-rose-500">*</span> : null}
      </span>
      <input
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="mt-1 w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </label>
  );
}

function SupplierProfile({
  supplier,
  transactions,
  onBack,
  onAddEntry,
  onDeleteEntry,
  onDeleteSupplier,
}: {
  supplier: SupplierWithBalance;
  transactions: SupplierTransaction[];
  onBack: () => void;
  onAddEntry: AddEntryFn;
  onDeleteEntry: DeleteEntryFn;
  onDeleteSupplier: DeleteSupplierFn;
}) {
  const [sheet, setSheet] = useState<SupplierEntryType | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const entries = useMemo(
    () =>
      transactions
        .filter((t) => t.supplier_id === supplier.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [transactions, supplier.id],
  );

  const address = [supplier.address_flat, supplier.address_area, supplier.address_city, supplier.address_state, supplier.address_pincode]
    .filter(Boolean)
    .join(', ');

  const payable = supplier.balance > 0;
  const receivable = supplier.balance < 0;

  const openSheet = (type: SupplierEntryType) => {
    setSheet(type);
    setAmount('');
    setNote('');
    setError(null);
  };

  const submitEntry = async () => {
    const value = parseFloat(amount);
    if (!sheet) return;
    setBusy(true);
    setError(null);
    const res = await onAddEntry({ supplierId: supplier.id, type: sheet, amount: value, note });
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setSheet(null);
  };

  const handleReport = () => {
    openSupplierReport(supplier, transactions);
  };

  const shareWhatsApp = () => {
    const line =
      supplier.balance > 0
        ? `You will give ${formatRupees(supplier.balance)}`
        : supplier.balance < 0
          ? `You will get ${formatRupees(-supplier.balance)}`
          : 'Account settled';
    const msg = `Ledger Report — ${supplier.name}\n${line}\nTotal taken: ${formatRupees(supplier.total_got)}\nTotal given: ${formatRupees(supplier.total_gave)}\nEntries: ${entries.length}`;
    const digits = supplier.phone ? supplier.phone.replace(/\D/g, '') : '';
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleDeleteSupplier = async () => {
    if (!window.confirm(`Delete ${supplier.name}? All ${entries.length} entries will be removed. This cannot be undone.`)) return;
    const res = await onDeleteSupplier(supplier.id);
    if (res.error) {
      setError(res.error);
      return;
    }
    onBack();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm text-blue-100 hover:text-white">
            <ArrowLeft size={16} /> Suppliers
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium hover:bg-white/25 transition-colors"
            >
              <FileText size={15} /> Report
            </button>
            <button
              type="button"
              onClick={handleDeleteSupplier}
              className="p-2 rounded-lg hover:bg-white/15 transition-colors"
              aria-label="Delete supplier"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center">
            <UserRound size={26} />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold truncate">{supplier.name}</h2>
            {supplier.phone ? (
              <p className="text-sm text-blue-100 flex items-center gap-1">
                <Phone size={12} /> {supplier.phone}
              </p>
            ) : null}
            {address ? (
              <p className="text-xs text-blue-200 flex items-start gap-1 mt-0.5">
                <MapPin size={11} className="mt-0.5 flex-shrink-0" /> <span className="truncate">{address}</span>
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className={[
          'rounded-3xl p-5 text-white shadow-sm',
          payable
            ? 'bg-gradient-to-br from-rose-500 to-rose-600'
            : receivable
              ? 'bg-gradient-to-br from-emerald-500 to-emerald-600'
              : 'bg-gradient-to-br from-slate-500 to-slate-600',
        ].join(' ')}
      >
        <p className="text-xs uppercase tracking-wide opacity-80">
          {payable ? 'You will give' : receivable ? 'You will get' : 'Settled'}
        </p>
        <p className="text-3xl font-bold mt-1">{formatRupees(Math.abs(supplier.balance))}</p>
        <p className="text-xs opacity-75 mt-1">
          Total taken {formatRupees(supplier.total_got)} · Total given {formatRupees(supplier.total_gave)}
        </p>
      </div>

      <div className="rounded-3xl bg-white border border-blue-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-blue-50">
          <h3 className="text-sm font-semibold text-blue-900 uppercase tracking-wide">Transaction History</h3>
        </div>
        {entries.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No entries yet. Use the buttons below.</p>
        ) : (
          <ul className="divide-y divide-blue-50">
            {entries.map((t, i) => {
              const balanceAfter = entries
                .slice(i)
                .reduce((s, e) => s + (e.type === 'got' ? Number(e.amount) : -Number(e.amount)), 0);
              return (
                <li key={t.id} className="px-4 py-3 flex items-start gap-3 hover:bg-blue-50/40">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={[
                          'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          t.type === 'gave' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700',
                        ].join(' ')}
                      >
                        {t.type === 'gave' ? 'YOU GAVE' : 'YOU GOT'}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{formatRupees(Number(t.amount))}</span>
                    </div>
                    {t.note ? <p className="text-sm text-slate-600 mt-0.5">{t.note}</p> : null}
                    <p className="text-xs text-slate-400 mt-0.5">
                      {formatDate(t.created_at)} · {formatTime(t.created_at)}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-slate-500 font-medium">
                      {balanceAfter > 0
                        ? `Bal ${formatRupees(balanceAfter)}`
                        : balanceAfter < 0
                          ? `Bal ${formatRupees(-balanceAfter)}`
                          : 'Settled'}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(t.id)}
                      className="mt-1 text-slate-300 hover:text-rose-500"
                      aria-label="Delete entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={shareWhatsApp}
        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 py-3 font-medium hover:bg-emerald-100 transition-colors"
      >
        <MessageCircle size={18} /> Share summary on WhatsApp
      </button>

      <div className="sticky bottom-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => openSheet('gave')}
          className="rounded-2xl bg-rose-600 text-white py-4 font-bold text-base shadow-lg shadow-rose-200 hover:bg-rose-700 active:scale-[0.98] transition-all"
        >
          YOU GAVE ₹
        </button>
        <button
          type="button"
          onClick={() => openSheet('got')}
          className="rounded-2xl bg-emerald-600 text-white py-4 font-bold text-base shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-[0.98] transition-all"
        >
          YOU GOT ₹
        </button>
      </div>

      {sheet ? (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex items-end sm:items-center sm:justify-center" onClick={() => setSheet(null)}>
          <div className="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {sheet === 'gave' ? 'You gave money' : 'You got maal'}
              </h3>
              <button type="button" onClick={() => setSheet(null)} aria-label="Close" className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <label className="block">
              <span className="text-xs text-slate-500 font-medium">Amount (₹) *</span>
              <input
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-blue-200 px-4 py-3 text-2xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="block mt-3">
              <span className="text-xs text-slate-500 font-medium">Note</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. 500 nebulizers"
                className="mt-1 w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            {error ? <p className="mt-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p> : null}
            <button
              type="button"
              onClick={submitEntry}
              disabled={busy || !amount || !(parseFloat(amount) > 0)}
              className={[
                'mt-4 w-full rounded-xl text-white py-3 font-semibold disabled:opacity-40 transition-colors flex items-center justify-center gap-2',
                sheet === 'gave' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700',
              ].join(' ')}
            >
              {busy ? <Loader2 size={18} className="animate-spin" /> : null} Save Entry
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
