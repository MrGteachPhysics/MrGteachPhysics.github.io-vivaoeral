import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { align, heardAnywhere, heardTokens } from '../lib/text.js';
import { HESITATION_MS, scoreRun } from '../lib/progress.js';

const SpeechRecognitionImpl =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition || null
    : null;

export const recognitionSupported = Boolean(SpeechRecognitionImpl);

const GLIDE_DELAY_MS = 320; // hold Space this long before the cursor starts gliding
const MAX_QUICK_RESTARTS = 5;

/** Recogniser error codes → what the student sees and whether the run can go on. */
const ERRORS = {
  'not-allowed': {
    fatal: true,
    fallback: true,
    message: 'Microphone access is blocked. Switched to Spacebar mode, so you can still run the lesson.',
  },
  'service-not-allowed': {
    fatal: true,
    fallback: true,
    message: 'This browser won’t start speech recognition here. Switched to Spacebar mode.',
  },
  'audio-capture': {
    fatal: true,
    fallback: true,
    message: 'No microphone was found. Plug one in, or use Spacebar mode.',
  },
  network: {
    fatal: true,
    fallback: false,
    message: 'The speech service couldn’t be reached. Check your connection and start again.',
  },
  'language-not-supported': {
    fatal: true,
    fallback: true,
    message: 'This browser can’t recognise this language. Switched to Spacebar mode.',
  },
  'bad-grammar': { fatal: false },
  'no-speech': { fatal: false },
  aborted: { fatal: false },
};

function emptyStates(n) {
  return Array.from({ length: n }, () => 'pending');
}

/**
 * Live speech/pacing engine.
 *
 * input 'mic'  — SpeechRecognition (continuous + interim) advances the cursor on matched words.
 *               Space skips a stuck word (marked missed).
 * input 'keys' — Space taps advance one word; holding Space glides at target pace.
 */
export function useSpeechPacer({ words, lang, locale, targetWpm, input, onFallback }) {
  const targets = useMemo(() => words.map((w) => w.norm), [words]);
  const n = words.length;
  const msPerWord = 60000 / targetWpm;

  const [status, setStatus] = useState('idle'); // idle | starting | running | done
  const [cursor, setCursor] = useState(0);
  const [states, setStates] = useState(() => emptyStates(n));
  const [hesitations, setHesitations] = useState(0);
  const [stalling, setStalling] = useState(false);
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  // Mutable run state read by event handlers and animation frames.
  const run = useRef(null);
  const recRef = useRef(null);
  const glideRef = useRef({ timeout: null, interval: null });

  const newRun = useCallback(
    () => ({
      id: Math.random(),
      input,
      cursor: 0,
      states: emptyStates(n),
      times: Array(n).fill(null),
      heardAs: Array(n).fill(''), // what the recogniser wrote where a word was missed
      alts: new Set(), // every token from every alternative the recogniser offered
      t0: null,
      last: null,
      stallFlagged: false,
      hesitations: 0,
      sessionBase: 0,
      restarts: [],
      fatal: false,
      done: false,
    }),
    [input, n],
  );

  const stopGlide = useCallback(() => {
    clearTimeout(glideRef.current.timeout);
    clearInterval(glideRef.current.interval);
    glideRef.current = { timeout: null, interval: null };
  }, []);

  const teardownRecognition = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (!rec) return;
    rec.onresult = rec.onerror = rec.onend = rec.onstart = null;
    try {
      rec.abort();
    } catch {
      /* already stopped */
    }
    setListening(false);
  }, []);

  const finish = useCallback(
    (r) => {
      if (r.done) return;
      r.done = true;
      stopGlide();
      teardownRecognition();

      // Words never reached count as missed.
      for (let i = r.cursor; i < n; i++) r.states[i] = 'missed';
      // Last chance: a missed word that showed up in any alternative guess was said.
      if (r.input === 'mic') {
        r.states.forEach((st, i) => {
          if (st === 'missed' && heardAnywhere(targets[i], r.alts, lang)) r.states[i] = 'clean';
        });
      }

      const hitTimes = r.times.filter((t) => t != null);
      const first = hitTimes.length ? Math.min(...hitTimes) : null;
      const last = hitTimes.length ? Math.max(...hitTimes) : null;
      const span = first != null && last > first ? last - first : 0;
      const passed = r.states.filter((s) => s !== 'pending').length;
      const avgWpm = span > 0 ? Math.round(((passed - 1) / span) * 60000) : 0;
      const missed = r.states.filter((s) => s === 'missed').length;
      const accuracy = r.input === 'mic' ? (n - missed) / n : null;

      const tricky = [];
      r.states.forEach((s, i) => {
        if (s === 'missed' || s === 'hesitant') tricky.push({ index: i, state: s, heard: r.heardAs[i] || '' });
      });

      const summary = {
        input: r.input,
        accuracy,
        avgWpm,
        targetWpm,
        hesitations: r.hesitations,
        durationMs: span,
        clean: r.states.filter((s) => s === 'clean').length,
        missed,
        total: n,
        tricky,
      };
      summary.stars = scoreRun(summary);

      setStates([...r.states]);
      setCursor(n);
      setStalling(false);
      setResult(summary);
      setStatus('done');
    },
    [lang, n, stopGlide, targetWpm, targets, teardownRecognition],
  );

  /** Commit word `index` as hit or skip. Monotonic: never moves the cursor back. */
  const commit = useCallback(
    (index, kind, now = performance.now(), heard = '') => {
      const r = run.current;
      if (!r || r.done || index < r.cursor || index >= n) return;

      if (kind === 'skip') {
        // Not in the top guess; still accept it if an alternative guess had it.
        const rescued = r.input === 'mic' && heardAnywhere(targets[index], r.alts, lang);
        r.states[index] = rescued ? 'clean' : 'missed';
        r.heardAs[index] = rescued ? '' : heard;
      } else {
        const gap = r.last == null ? 0 : now - r.last;
        if (gap > HESITATION_MS && !r.stallFlagged) r.hesitations += 1;
        r.states[index] = gap > HESITATION_MS || r.stallFlagged ? 'hesitant' : 'clean';
        r.times[index] = now;
        r.last = now;
        r.stallFlagged = false;
        if (r.t0 == null) r.t0 = now;
      }
      r.cursor = index + 1;

      setStates([...r.states]);
      setCursor(r.cursor);
      setHesitations(r.hesitations);
      setStalling(false);
      if (r.cursor >= n) finish(r);
    },
    [finish, lang, n, targets],
  );

  // ---- Speech recognition -------------------------------------------------

  const startRecognition = useCallback(
    (r) => {
      const rec = new SpeechRecognitionImpl();
      rec.lang = locale;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 4;
      recRef.current = rec;
      r.sessionBase = r.cursor;

      rec.onstart = () => {
        if (run.current !== r) return;
        setListening(true);
        setStatus((s) => (s === 'starting' ? 'running' : s));
      };

      rec.onresult = (event) => {
        if (run.current !== r || r.done) return;
        let transcript = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          transcript += ` ${text}`;
          if (!result.isFinal) interim += ` ${text}`;
          for (let a = 0; a < result.length; a++) {
            for (const tok of heardTokens(result[a]?.transcript ?? '')) r.alts.add(tok);
          }
        }
        setHeard((interim || transcript).trim().split(/\s+/).slice(-8).join(' '));
        const now = performance.now();
        let revised = false;
        for (const ev of align(targets, r.sessionBase, heardTokens(transcript), lang)) {
          if (ev.t >= r.cursor) {
            commit(ev.t, ev.kind, now, ev.heard);
          } else if (ev.kind === 'hit' && ev.t >= r.sessionBase && r.states[ev.t] === 'missed') {
            // Chrome revised an early guess and the word is there after all.
            r.states[ev.t] = 'clean';
            r.heardAs[ev.t] = '';
            revised = true;
          }
        }
        if (revised) setStates([...r.states]);
      };

      rec.onerror = (event) => {
        if (run.current !== r) return;
        const info = ERRORS[event.error] ?? {
          fatal: true,
          fallback: false,
          message: `Speech recognition stopped (${event.error}). Start again to retry.`,
        };
        if (!info.fatal) return;
        r.fatal = true;
        setError({ code: event.error, message: info.message });
        teardownRecognition();
        run.current = null;
        setStatus('idle');
        setStates(emptyStates(n));
        setCursor(0);
        if (info.fallback) onFallback?.();
      };

      rec.onend = () => {
        if (run.current !== r || r.done || r.fatal) return;
        setListening(false);
        // Chrome ends continuous sessions after silence or ~60s; resume where we are.
        const now = performance.now();
        r.restarts = r.restarts.filter((t) => now - t < 4000);
        r.restarts.push(now);
        if (r.restarts.length > MAX_QUICK_RESTARTS) {
          setError({
            code: 'unstable',
            message: 'Speech recognition keeps stopping. Try Spacebar mode or reload the page.',
          });
          teardownRecognition();
          run.current = null;
          setStatus('idle');
          return;
        }
        try {
          startRecognition(r);
        } catch {
          setError({ code: 'restart', message: 'Couldn’t restart the microphone. Start the run again.' });
          setStatus('idle');
        }
      };

      rec.start();
    },
    [commit, lang, locale, n, onFallback, targets, teardownRecognition],
  );

  // ---- Public controls ------------------------------------------------------

  const reset = useCallback(() => {
    stopGlide();
    teardownRecognition();
    run.current = null;
    setStatus('idle');
    setCursor(0);
    setStates(emptyStates(n));
    setHesitations(0);
    setStalling(false);
    setHeard('');
    setResult(null);
  }, [n, stopGlide, teardownRecognition]);

  const start = useCallback(() => {
    reset();
    setError(null);
    const r = newRun();
    run.current = r;
    if (input === 'mic') {
      if (!recognitionSupported) {
        setError({
          code: 'unsupported',
          message: 'This browser has no speech recognition. Use Chrome, Edge or Safari, or Spacebar mode.',
        });
        run.current = null;
        onFallback?.();
        return;
      }
      setStatus('starting');
      try {
        startRecognition(r);
      } catch (err) {
        run.current = null;
        setStatus('idle');
        setError({
          code: 'start-failed',
          message: 'The microphone couldn’t start. Switched to Spacebar mode.',
          detail: String(err?.message ?? err),
        });
        onFallback?.();
      }
    } else {
      setStatus('running');
    }
  }, [input, newRun, onFallback, reset, startRecognition]);

  /** Space pressed: advance (keys) or skip a stuck word (mic). */
  const press = useCallback(() => {
    const r = run.current;
    if (!r || r.done) return;
    if (r.input === 'mic') {
      commit(r.cursor, 'skip');
      return;
    }
    commit(r.cursor, 'hit');
    stopGlide();
    glideRef.current.timeout = setTimeout(() => {
      glideRef.current.interval = setInterval(() => {
        const cur = run.current;
        if (!cur || cur.done) return stopGlide();
        commit(cur.cursor, 'hit');
      }, msPerWord);
    }, GLIDE_DELAY_MS);
  }, [commit, msPerWord, stopGlide]);

  const release = useCallback(() => stopGlide(), [stopGlide]);

  /** End now; remaining words count as missed. */
  const finishNow = useCallback(() => {
    if (run.current && !run.current.done) finish(run.current);
  }, [finish]);

  const dismissError = useCallback(() => setError(null), []);

  // Stall detector: flags a hesitation as soon as a pause passes 1.5s.
  useEffect(() => {
    if (status !== 'running') return undefined;
    const id = setInterval(() => {
      const r = run.current;
      if (!r || r.done || r.last == null || r.stallFlagged) return;
      if (performance.now() - r.last > HESITATION_MS) {
        r.stallFlagged = true;
        r.hesitations += 1;
        setHesitations(r.hesitations);
        setStalling(true);
      }
    }, 100);
    return () => clearInterval(id);
  }, [status]);

  // New passage or input mode: drop any run in progress.
  useEffect(() => {
    reset();
  }, [words, input, reset]);

  // A fallback notice must survive the switch to Spacebar mode; clear it only on a new passage.
  useEffect(() => {
    setError(null);
  }, [words]);

  useEffect(
    () => () => {
      stopGlide();
      teardownRecognition();
    },
    [stopGlide, teardownRecognition],
  );

  /** Snapshot for animation frames and the HUD (reads refs, no re-render). */
  const sample = useCallback(() => {
    const r = run.current;
    const now = performance.now();
    if (!r || r.t0 == null) {
      return { pacer: null, delta: 0, wpm: null, accuracy: null, elapsed: 0 };
    }
    const pacer = Math.min(n, 1 + (now - r.t0) / msPerWord);
    const delta = r.cursor - pacer;

    const timed = [];
    for (let i = 0; i < r.cursor; i++) if (r.times[i] != null) timed.push(r.times[i]);
    const windowSize = Math.min(8, timed.length);
    let wpm = null;
    if (windowSize >= 2) {
      const startT = timed[timed.length - windowSize];
      const end = r.done ? timed[timed.length - 1] : now;
      wpm = Math.round(((windowSize - 1) / (end - startT)) * 60000);
    }
    const passed = r.cursor;
    const missed = r.states.slice(0, passed).filter((s) => s === 'missed').length;
    const accuracy = r.input === 'mic' && passed ? (passed - missed) / passed : null;
    return { pacer, delta, wpm, accuracy, elapsed: now - r.t0 };
  }, [msPerWord, n]);

  return {
    status,
    cursor,
    states,
    hesitations,
    stalling,
    heard,
    listening,
    error,
    result,
    start,
    stop: reset,
    press,
    release,
    finishNow,
    dismissError,
    sample,
  };
}
