import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal typings for the Web Speech API (not in standard TS lib).
interface SpeechRecognitionResultLike {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}
interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type MicStatus = 'idle' | 'listening' | 'error' | 'unsupported';

export function useSpeechRecognition(opts: {
  lang?: string;
  onFinal: (text: string) => void;
}) {
  const { lang = 'hi-IN', onFinal } = opts;
  const [status, setStatus] = useState<MicStatus>('idle');
  const [interim, setInterim] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const supported = getSpeechRecognition() !== null;

  // Set unsupported once on mount.
  useEffect(() => {
    if (!supported) setStatus('unsupported');
  }, [supported]);

  const stop = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
    }
    setStatus('idle');
    setInterim('');
  }, []);

  const start = useCallback(async () => {
    setErrorMessage(null);
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setStatus('unsupported');
      return;
    }

    // Request mic permission explicitly first (better for mobile browsers).
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop tracks immediately; speech recognition manages its own stream.
      stream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      setStatus('error');
      setErrorMessage(
        err instanceof DOMException && err.name === 'NotAllowed'
          ? 'Microphone permission denied. Please allow mic access in your browser settings.'
          : 'Could not access the microphone. Check your device settings.',
      );
      return;
    }

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => setStatus('listening');
    rec.onend = () => {
      setStatus('idle');
      setInterim('');
    };
    rec.onerror = (e) => {
      setStatus('error');
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setErrorMessage('Microphone permission denied. Please allow mic access.');
      } else if (e.error === 'no-speech') {
        setErrorMessage('No speech detected. Try again.');
      } else if (e.error === 'network') {
        setErrorMessage('Network error during speech recognition.');
      } else {
        setErrorMessage(`Speech recognition error: ${e.error}`);
      }
    };
    rec.onresult = (e) => {
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r.transcript;
        else interimText += r.transcript;
      }
      setInterim(interimText);
      if (finalText.trim()) {
        setInterim('');
        onFinalRef.current(finalText.trim());
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      // start() can throw if called too quickly after stop(); ignore.
    }
  }, [lang]);

  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  return { status, interim, errorMessage, supported, start, stop };
}
