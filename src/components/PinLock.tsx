import { useState } from 'react';
import { Lock, KeyRound, Loader2, AlertCircle, CheckCircle2, Delete } from 'lucide-react';

const PIN_KEY = 'bahi-khata-pin';

export function getStoredPin(): string | null {
  return localStorage.getItem(PIN_KEY);
}

export function setStoredPin(pin: string) {
  localStorage.setItem(PIN_KEY, pin);
}

export function clearStoredPin() {
  localStorage.removeItem(PIN_KEY);
}

type Props = {
  onUnlock: () => void;
};

export function PinLock({ onUnlock }: Props) {
  const hasPin = getStoredPin() !== null;
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'enter' | 'setup' | 'reset'>(hasPin ? 'enter' : 'setup');
  const [confirmPin, setConfirmPin] = useState('');

  const handleReset = () => {
    if (!window.confirm('Reset PIN? Your saved PIN will be erased and you can set a new one next time. The ledger data is not deleted.')) {
      return;
    }
    clearStoredPin();
    setMode('setup');
    setPin('');
    setConfirmPin('');
    setError(null);
  };

  const submit = async (value: string) => {
    setBusy(true);
    setError(null);
    await new Promise((r) => setTimeout(r, 350));
    if (mode === 'setup') {
      if (!confirmPin) {
        setConfirmPin(value);
        setPin('');
        setBusy(false);
        return;
      }
      if (value !== confirmPin) {
        setError("PINs don't match. Start again.");
        setPin('');
        setConfirmPin('');
        setBusy(false);
        return;
      }
      setStoredPin(value);
      onUnlock();
      return;
    }
    if (value === getStoredPin()) {
      onUnlock();
      return;
    }
    setError('Wrong PIN. Try again.');
    setPin('');
    setBusy(false);
  };

  const press = (key: string) => {
    if (busy) return;
    if (key === 'del') {
      setPin((p) => p.slice(0, -1));
      setError(null);
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    setError(null);
    if (next.length === 4) void submit(next);
  };

  const title = mode === 'setup' ? (confirmPin ? 'Confirm your new PIN' : 'Set a 4-digit PIN') : 'Enter your PIN';

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/60 to-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-3xl border border-emerald-100 shadow-sm p-6 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white">
          {mode === 'setup' ? <KeyRound size={26} /> : <Lock size={26} />}
        </div>
        <h1 className="mt-4 text-xl font-bold text-emerald-900">Bahi Khata</h1>
        <p className="mt-1 text-sm text-gray-500">{title}</p>

        <div className="mt-6 flex justify-center gap-3" aria-label="PIN digits">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={[
                'w-4 h-4 rounded-full border-2 transition-colors',
                pin.length > i ? 'bg-emerald-600 border-emerald-600' : 'border-gray-300 bg-white',
              ].join(' ')}
            />
          ))}
        </div>

        {error ? (
          <p className="mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-center justify-center gap-1.5">
            <AlertCircle size={14} /> {error}
          </p>
        ) : null}
        {busy ? (
          <p className="mt-4 text-sm text-emerald-700 flex items-center justify-center gap-2">
            <Loader2 size={14} className="animate-spin" /> Checking…
          </p>
        ) : null}
        {mode === 'setup' && confirmPin ? (
          <p className="mt-4 text-xs text-emerald-700 flex items-center justify-center gap-1.5">
            <CheckCircle2 size={14} /> First PIN saved. Please repeat it.
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => press(k)}
              disabled={busy}
              className="h-14 rounded-2xl border border-emerald-100 bg-white text-xl font-semibold text-gray-900 hover:bg-emerald-50 active:scale-95 transition-transform disabled:opacity-50"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            disabled={busy || mode === 'setup'}
            className="h-14 rounded-2xl text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-30"
          >
            Forgot PIN?
          </button>
          <button
            type="button"
            onClick={() => press('0')}
            disabled={busy}
            className="h-14 rounded-2xl border border-emerald-100 bg-white text-xl font-semibold text-gray-900 hover:bg-emerald-50 active:scale-95 transition-transform disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => press('del')}
            disabled={busy || pin.length === 0}
            className="h-14 rounded-2xl border border-emerald-100 bg-white text-gray-700 hover:bg-emerald-50 disabled:opacity-30"
            aria-label="Delete last digit"
          >
            <Delete size={20} className="mx-auto" />
          </button>
        </div>
      </div>
    </div>
  );
}
