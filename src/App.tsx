import { useMemo, useState } from 'react';
import { BookOpenText, Wallet, TrendingUp, AlertTriangle, Bell, Settings, X, Lock, ShieldCheck, Truck, Users } from 'lucide-react';
import { useLedger } from '@/lib/useLedger';
import { VoiceInput } from '@/components/VoiceInput';
import { CustomerList } from '@/components/CustomerList';
import { CustomerDetail } from '@/components/CustomerDetail';
import { SupplierSection } from '@/components/SupplierSection';
import { PinLock, getStoredPin, clearStoredPin } from '@/components/PinLock';
import type { ParsedTransaction } from '@/lib/parseTransaction';
import type { CustomerWithBalance } from '@/lib/supabase';
import { formatRupees } from '@/lib/format';

function App() {
  const ledger = useLedger();
  const [unlocked, setUnlocked] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [tab, setTab] = useState<'customers' | 'suppliers'>('customers');
  const [selected, setSelected] = useState<CustomerWithBalance | null>(null);
  const [remindCustomer, setRemindCustomer] = useState<CustomerWithBalance | null>(null);

  const stats = useMemo(() => {
    const totalPending = ledger.customers
      .filter((c) => c.balance > 0)
      .reduce((s, c) => s + c.balance, 0);
    const totalUdhar = ledger.customers.reduce((s, c) => s + c.total_udhar, 0);
    const totalPaid = ledger.customers.reduce((s, c) => s + c.total_jama, 0);
    const overdueCount = ledger.customers.filter(
      (c) =>
        c.balance > 0 &&
        c.last_udhar_at &&
        (new Date().getTime() - new Date(c.last_udhar_at).getTime()) / (1000 * 60 * 60 * 24) > 15,
    ).length;
    return { totalPending, totalUdhar, totalPaid, overdueCount };
  }, [ledger.customers]);

  const handleSubmit = async (parsed: ParsedTransaction) => {
    if (!parsed.name) return { error: 'Could not detect customer name.' };
    if (parsed.amount === null) return { error: 'Could not detect an amount.' };
    return ledger.addTransaction({
      name: parsed.name,
      amount: parsed.amount,
      type: parsed.type,
      note: parsed.note,
      rawText: parsed.raw,
    });
  };

  // Keep selected in sync with latest data after refresh.
  const selectedLive = useMemo(
    () => (selected ? ledger.customers.find((c) => c.id === selected.id) ?? selected : null),
    [selected, ledger.customers],
  );

  if (!unlocked) return <PinLock onUnlock={() => setUnlocked(true)} />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/60 to-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-emerald-100">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
            <BookOpenText size={22} />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-emerald-900 leading-tight">Bahi Khata</h1>
            <p className="text-xs text-emerald-700/70">Voice udhar ledger</p>
          </div>
          {stats.overdueCount > 0 ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1">
              <Bell size={12} /> {stats.overdueCount} reminder{stats.overdueCount > 1 ? 's' : ''}
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
            aria-label="Settings"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Settings sheet */}
      {showSettings ? (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex items-end sm:items-center sm:justify-center"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Settings size={20} className="text-emerald-700" /> Settings
              </h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close settings"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-2xl border border-emerald-100 p-4">
              <div className="flex items-center gap-2 text-emerald-900 font-medium">
                <Lock size={18} /> PIN lock
              </div>
              <p className="mt-1 text-sm text-gray-500">
                {getStoredPin()
                  ? 'A PIN is set on this device. The dashboard asks for it when the app opens.'
                  : 'No PIN is set. Anyone opening the app can see the ledger.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUnlocked(false);
                    setShowSettings(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                >
                  <Lock size={14} /> Lock now
                </button>
                {getStoredPin() ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm('Reset PIN? The saved PIN is erased and you can set a new one next time. Ledger data is not deleted.')) return;
                      clearStoredPin();
                      setUnlocked(false);
                      setShowSettings(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
                  >
                    <ShieldCheck size={14} /> Reset PIN
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <main className="max-w-2xl mx-auto px-4 py-5 pb-32 space-y-5">
        {/* Section tabs */}
        <div className="flex bg-white border border-emerald-100 rounded-2xl p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={
              tab === 'customers'
                ? 'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white py-2 text-sm font-semibold shadow-sm'
                : 'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl text-emerald-800 py-2 text-sm font-medium hover:bg-emerald-50 transition-colors'
            }
          >
            <Users size={16} /> Customers
          </button>
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={
              tab === 'suppliers'
                ? 'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-white py-2 text-sm font-semibold shadow-sm'
                : 'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl text-blue-800 py-2 text-sm font-medium hover:bg-blue-50 transition-colors'
            }
          >
            <Truck size={16} /> Suppliers
          </button>
        </div>

        {tab === 'suppliers' ? <SupplierSection /> : (
        <>
        {/* Stat cards */}
        <section className="grid grid-cols-3 gap-2">
          <StatCard
            label="Pending"
            value={formatRupees(stats.totalPending)}
            icon={<Wallet size={16} />}
            tone="rose"
          />
          <StatCard
            label="Udhar"
            value={formatRupees(stats.totalUdhar)}
            icon={<TrendingUp size={16} />}
            tone="emerald"
          />
          <StatCard
            label="Collected"
            value={formatRupees(stats.totalPaid)}
            icon={<TrendingUp size={16} />}
            tone="amber"
          />
        </section>

        {ledger.error ? (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700 flex items-center gap-2">
            <AlertTriangle size={16} /> {ledger.error}
          </div>
        ) : null}

        {/* Voice input */}
        <VoiceInput onSubmit={handleSubmit} />

        {/* Customer list */}
        {ledger.loading ? (
          <div className="rounded-3xl bg-white border border-emerald-100 p-8 text-center text-gray-400 text-sm">
            Loading your ledger…
          </div>
        ) : (
          <CustomerList
            customers={ledger.customers}
            onSelect={setSelected}
            onRemind={setRemindCustomer}
          />
        )}

        <p className="text-center text-xs text-gray-400 pt-2">
          Say things like “Raju 1 kg aata 100” or “Raju ne 100 diye” · Data is saved on this device's account.
        </p>
        </>
        )}
      </main>

      {/* Selected customer detail */}
      {selectedLive ? (
        <CustomerDetail
          customer={selectedLive}
          transactions={ledger.transactions}
          onClose={() => setSelected(null)}
          onDeleteTransaction={ledger.deleteTransaction}
          onDeleteCustomer={ledger.deleteCustomer}
        />
      ) : null}

      {/* Reminder quick action from list */}
      {remindCustomer && !selectedLive ? (
        <CustomerDetail
          customer={remindCustomer}
          transactions={ledger.transactions}
          onClose={() => setRemindCustomer(null)}
          onDeleteTransaction={ledger.deleteTransaction}
          onDeleteCustomer={ledger.deleteCustomer}
        />
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: 'rose' | 'emerald' | 'amber';
}) {
  const tones: Record<string, string> = {
    rose: 'bg-rose-50 border-rose-100 text-rose-700',
    emerald: 'bg-emerald-50 border-emerald-100 text-emerald-700',
    amber: 'bg-amber-50 border-amber-100 text-amber-700',
  };
  return (
    <div className={`rounded-2xl border p-3 ${tones[tone]}`}>
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-semibold opacity-80">
        {icon} {label}
      </div>
      <p className="text-base font-bold mt-1 leading-tight">{value}</p>
    </div>
  );
}

export default App;
