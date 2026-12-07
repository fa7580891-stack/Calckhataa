import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Type, X, Send, AlertCircle, Loader2, Volume2, ReceiptText } from 'lucide-react';
import { useSpeechRecognition } from '@/lib/useSpeechRecognition';
import { parseTransaction, type ParsedTransaction } from '@/lib/parseTransaction';
import { formatRupees } from '@/lib/format';

type Props = {
  onSubmit: (parsed: ParsedTransaction) => Promise<{ error: string | null }>;
};

export function VoiceInput({ onSubmit }: Props) {
  const [textInput, setTextInput] = useState('');
  const [showText, setShowText] = useState(false);
  const [lastParsed, setLastParsed] = useState<ParsedTransaction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmMsg, setConfirmMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const { status, interim, errorMessage, supported, start, stop } = useSpeechRecognition({
    lang: 'hi-IN',
    onFinal: (text) => {
      handleText(text);
    },
  });

  const handleText = (raw: string) => {
    const parsed = parseTransaction(raw);
    setLastParsed(parsed);
    setSubmitError(null);
    setConfirmMsg(null);
  };

  const handleMicClick = () => {
    if (status === 'listening') {
      stop();
      return;
    }
    void start();
  };

  const handleTextSubmit = () => {
    if (!textInput.trim()) return;
    handleText(textInput.trim());
  };

  const confirm = async () => {
    if (!lastParsed) return;
    if (!lastParsed.name || lastParsed.amount === null) {
      setSubmitError('Could not read name and amount. Try saying: "Raju 1 kg aata 100".');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    const res = await onSubmit(lastParsed);
    setSubmitting(false);
    if (res.error) {
      setSubmitError(res.error);
      return;
    }
    const action = lastParsed.type === 'jama' ? 'Payment recorded' : 'Udhar recorded';
    setConfirmMsg(`${action}: ${lastParsed.name} ₹${lastParsed.amount}`);
    setLastParsed(null);
    setTextInput('');
    setTimeout(() => setConfirmMsg(null), 3000);
  };

  const editParsed = (field: 'name' | 'amount' | 'type', value: string) => {
    if (!lastParsed) return;
    if (field === 'amount') {
      const num = parseFloat(value);
      setLastParsed({ ...lastParsed, amount: isNaN(num) ? null : num });
    } else if (field === 'type') {
      setLastParsed({ ...lastParsed, type: value as 'udhar' | 'jama' });
    } else {
      setLastParsed({ ...lastParsed, name: value });
    }
  };

  const removeLine = (index: number) => {
    if (!lastParsed) return;
    const lines = lastParsed.lines.filter((_, i) => i !== index);
    setLastParsed({
      ...lastParsed,
      lines,
      amount: lines.reduce((s, l) => s + l.price, 0),
      note: lines.length
        ? lines.map((l) => [l.quantity, l.item, l.price].filter((p) => p !== null).join(' ')).join('\n')
        : null,
    });
  };

  useEffect(() => {
    if (showText) inputRef.current?.focus();
  }, [showText]);

  const listening = status === 'listening';

  const micLabel = useMemo(() => {
    if (status === 'unsupported') return 'Not supported on this browser';
    if (status === 'error') return 'Mic error — tap to retry';
    if (listening) return 'Listening… tap to stop';
    return 'Tap to speak';
  }, [status, listening]);

  return (
    <div className="rounded-3xl bg-white border border-emerald-100 shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-emerald-900 tracking-wide uppercase">
          Record Entry
        </h2>
        <button
          type="button"
          onClick={() => setShowText((s) => !s)}
          className="inline-flex items-center gap-1.5 text-sm text-emerald-700 hover:text-emerald-900 font-medium"
        >
          {showText ? <X size={16} /> : <Type size={16} />}
          {showText ? 'Hide text' : 'Type instead'}
        </button>
      </div>

      {showText ? (
        <div className="flex items-stretch gap-2 mb-3">
          <textarea
            ref={inputRef}
            rows={3}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={'One item per line, e.g.\n10 carton glucose 24288\n7 carton isabol 35390\nor: "Raju 1 kg aata 100"'}
            className="flex-1 rounded-xl border border-emerald-200 px-4 py-3 text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
          />
          <button
            type="button"
            onClick={handleTextSubmit}
            disabled={!textInput.trim()}
            className="self-stretch rounded-xl bg-emerald-600 text-white px-4 disabled:opacity-40 hover:bg-emerald-700 transition-colors"
            aria-label="Parse text"
          >
            <Send size={18} />
          </button>
        </div>
      ) : null}

      {/* Mic button */}
      <div className="flex flex-col items-center py-3">
        <button
          type="button"
          onClick={handleMicClick}
          disabled={status === 'unsupported'}
          className={[
            'relative flex items-center justify-center rounded-full transition-all duration-300',
            'w-24 h-24 sm:w-28 sm:h-28',
            listening
              ? 'bg-rose-500 scale-105 shadow-lg shadow-rose-200'
              : status === 'unsupported'
                ? 'bg-gray-300 cursor-not-allowed'
                : status === 'error'
                  ? 'bg-amber-500 shadow-lg shadow-amber-200'
                  : 'bg-emerald-600 shadow-lg shadow-emerald-200 hover:bg-emerald-700',
          ].join(' ')}
          aria-label={micLabel}
        >
          {listening ? (
            <span className="absolute inset-0 rounded-full bg-rose-400 animate-ping opacity-40" />
          ) : null}
          {status === 'unsupported' ? (
            <MicOff size={36} className="text-white" />
          ) : (
            <Mic size={36} className="text-white" />
          )}
        </button>
        <p className="mt-3 text-sm text-gray-600 text-center">{micLabel}</p>
        {listening && interim ? (
          <p className="mt-2 text-base text-gray-900 font-medium text-center max-w-md">
            <Volume2 size={14} className="inline mr-1 text-emerald-600" />
            {interim}
          </p>
        ) : null}
        {!supported && !showText ? (
          <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center max-w-md">
            Your browser doesn't support voice input. Use the “Type instead” button above.
          </p>
        ) : null}
        {errorMessage ? (
          <p className="mt-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-center max-w-md flex items-center gap-1.5">
            <AlertCircle size={14} /> {errorMessage}
          </p>
        ) : null}
      </div>

      {/* Parsed preview */}
      {lastParsed ? (
        <div className="mt-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Confirm the entry
            </p>
            <button
              type="button"
              onClick={() => setLastParsed(null)}
              className="text-gray-400 hover:text-gray-600"
              aria-label="Cancel"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            <label className="block">
              <span className="text-xs text-gray-500 font-medium">Customer</span>
              <input
                type="text"
                value={lastParsed.name}
                onChange={(e) => editParsed('name', e.target.value)}
                className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500 font-medium">Amount (₹)</span>
              <input
                type="number"
                inputMode="decimal"
                value={lastParsed.amount ?? ''}
                onChange={(e) => editParsed('amount', e.target.value)}
                className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-500 font-medium">Type</span>
              <select
                value={lastParsed.type}
                onChange={(e) => editParsed('type', e.target.value)}
                className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="udhar">Udhar (credit given)</option>
                <option value="jama">Jama (payment received)</option>
              </select>
            </label>
          </div>

          {lastParsed.lines.length > 0 ? (
            <div className="mb-3 rounded-xl border border-emerald-100 bg-white overflow-hidden">
              <div className="px-3 py-2 border-b border-emerald-50 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800">
                <ReceiptText size={14} /> Items
              </div>
              <ul className="divide-y divide-emerald-50">
                {lastParsed.lines.map((line, i) => (
                  <li key={i} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <span className="flex-1 min-w-0 text-gray-900">
                      {line.quantity !== null ? (
                        <span className="text-gray-500">{line.quantity} × </span>
                      ) : null}
                      {line.item}
                    </span>
                    <span className="font-semibold text-gray-900 tabular-nums">
                      {formatRupees(line.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(i)}
                      className="text-gray-300 hover:text-rose-500"
                      aria-label="Remove item"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="px-3 py-2 border-t border-emerald-50 flex items-center justify-between text-sm">
                <span className="font-medium text-gray-500">Total</span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  {formatRupees(lastParsed.amount ?? 0)}
                </span>
              </div>
            </div>
          ) : null}

          {lastParsed.lines.length === 0 && lastParsed.note ? (
            <p className="text-xs text-gray-500 mb-3">
              <span className="font-medium">Details:</span> {lastParsed.note}
            </p>
          ) : null}
          {lastParsed.lines.length === 0 ? (
            <p className="text-xs text-gray-400 mb-3 italic">
              Heard: “{lastParsed.raw}”
            </p>
          ) : null}

          <button
            type="button"
            onClick={confirm}
            disabled={submitting || !lastParsed.name || lastParsed.amount === null}
            className="w-full rounded-xl bg-emerald-600 text-white py-3 font-semibold text-base disabled:opacity-40 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : null}
            {submitting
              ? 'Saving…'
              : lastParsed.type === 'jama'
                ? `Record Payment ₹${lastParsed.amount ?? 0}`
                : `Record Udhar ₹${lastParsed.amount ?? 0}`}
          </button>
        </div>
      ) : null}

      {submitError ? (
        <p className="mt-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
          <AlertCircle size={14} /> {submitError}
        </p>
      ) : null}
      {confirmMsg ? (
        <p className="mt-3 text-sm text-emerald-800 bg-emerald-100 border border-emerald-200 rounded-lg px-3 py-2 text-center font-medium">
          {confirmMsg}
        </p>
      ) : null}
    </div>
  );
}
