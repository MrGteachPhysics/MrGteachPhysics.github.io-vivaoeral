import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const synth = typeof window !== 'undefined' ? window.speechSynthesis ?? null : null;
export const synthesisSupported = Boolean(synth && window.SpeechSynthesisUtterance);

// Well-known high-quality native voices, by locale.
const PREFERRED = {
  'fr-FR': ['Google français', 'Amélie', 'Thomas', 'Audrey', 'Aurélie', 'Microsoft Denise', 'Microsoft Henri'],
  'es-ES': ['Google español', 'Mónica', 'Jorge', 'Marisol', 'Microsoft Elvira', 'Microsoft Alvaro'],
};

const normLang = (l) => (l || '').replace('_', '-').toLowerCase();

function rankVoices(voices, locale) {
  const want = locale.toLowerCase();
  const prefix = want.slice(0, 2);
  const preferred = PREFERRED[locale] ?? [];
  return voices
    .filter((v) => normLang(v.lang).startsWith(prefix))
    .map((v) => {
      const exact = normLang(v.lang) === want;
      const pref = preferred.findIndex((p) => v.name.includes(p));
      let score = 0;
      if (exact) score += 100;
      if (pref !== -1) score += 50 - pref;
      if (/natural|premium|enhanced|neural/i.test(v.name)) score += 20;
      if (v.localService) score += 5;
      return { voice: v, exact, score };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Native reference audio through window.speechSynthesis.
 * Voices load asynchronously (voiceschanged); only matching-locale voices are offered.
 */
export function useSpeechSynthesis(locale, preferredName) {
  const [voices, setVoices] = useState(() => (synth ? synth.getVoices() : []));
  const [speaking, setSpeaking] = useState(null); // { sentence, word } while playing
  const [error, setError] = useState(null);
  const playId = useRef(0);

  useEffect(() => {
    if (!synth) return undefined;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener?.('voiceschanged', load);
    // Some engines never fire voiceschanged; poll briefly as a backstop.
    const t = setTimeout(load, 600);
    return () => {
      synth.removeEventListener?.('voiceschanged', load);
      clearTimeout(t);
    };
  }, []);

  const ranked = useMemo(() => rankVoices(voices, locale), [voices, locale]);
  const native = ranked.filter((r) => r.exact);
  const options = (native.length ? native : ranked).map((r) => r.voice);
  const voice = options.find((v) => v.name === preferredName) ?? options[0] ?? null;

  const cancel = useCallback(() => {
    playId.current += 1;
    if (synth) synth.cancel();
    setSpeaking(null);
  }, []);

  const makeUtterance = useCallback(
    (text, rate) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = locale;
      if (voice) u.voice = voice;
      u.rate = rate;
      u.pitch = 1;
      return u;
    },
    [locale, voice],
  );

  /**
   * Speak a passage sentence by sentence (avoids Chrome cutting long utterances)
   * and report the word being spoken when the voice emits boundary events.
   */
  const speakWords = useCallback(
    (words, rate) => {
      if (!synth) return;
      cancel();
      setError(null);
      const id = playId.current;
      const sentences = [];
      for (const w of words) {
        (sentences[w.sentence] ??= []).push(w);
      }
      synth.resume();
      sentences.forEach((group, si) => {
        let text = '';
        const offsets = [];
        for (const w of group) {
          if (text) text += ' ';
          offsets.push({ at: text.length, index: w.i });
          text += w.display;
        }
        const u = makeUtterance(text, rate);
        u.onstart = () => {
          if (playId.current === id) setSpeaking({ sentence: si, word: null });
        };
        u.onboundary = (e) => {
          if (playId.current !== id || (e.name && e.name !== 'word')) return;
          let hit = offsets[0];
          for (const o of offsets) if (o.at <= e.charIndex) hit = o;
          setSpeaking({ sentence: si, word: hit.index });
        };
        u.onend = () => {
          if (playId.current === id && si === sentences.length - 1) setSpeaking(null);
        };
        u.onerror = (e) => {
          if (e.error === 'interrupted' || e.error === 'canceled') return;
          if (playId.current !== id) return;
          setSpeaking(null);
          setError(
            e.error === 'not-allowed'
              ? 'Audio playback was blocked. Click Listen again.'
              : `Playback failed (${e.error}).`,
          );
        };
        synth.speak(u);
      });
    },
    [cancel, makeUtterance],
  );

  const speakOne = useCallback(
    (text, rate) => {
      if (!synth) return;
      cancel();
      synth.resume();
      synth.speak(makeUtterance(text, rate));
    },
    [cancel, makeUtterance],
  );

  useEffect(() => cancel, [cancel, locale]);

  return {
    supported: synthesisSupported,
    voice,
    options,
    hasNative: native.length > 0,
    speaking,
    error,
    speakWords,
    speakOne,
    cancel,
  };
}
