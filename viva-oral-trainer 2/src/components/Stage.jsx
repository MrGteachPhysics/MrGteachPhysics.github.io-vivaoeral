import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Keyboard, Mic, MicOff, Play, Square, Volume2, VolumeX, X } from 'lucide-react';
import Segmented from './Segmented.jsx';
import Teleprompter, { Syllables, WithLiaisons } from './Teleprompter.jsx';
import PaceTrack from './PaceTrack.jsx';
import Scorecard from './Scorecard.jsx';
import { recognitionSupported, useSpeechPacer } from '../hooks/useSpeechPacer.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';
import { WPM_MAX, WPM_MIN } from '../lib/progress.js';
import { LANGS } from '../data/index.js';

function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function Kbd({ children }) {
  return (
    <kbd className="num inline-flex h-5 min-w-5 items-center justify-center rounded border border-hairline bg-sheet px-1 text-[11px] text-ink-2">
      {children}
    </kbd>
  );
}

/** System notices stay neutral: amber and rose are reserved for word states. */
function Notice({ icon: Icon, children, onClose }) {
  return (
    <div role="status" className="arrive mb-6 flex items-start gap-3 rounded-lg border border-hairline bg-shelf px-4 py-3 text-[14px] leading-snug text-ink">
      {Icon && <Icon size={16} strokeWidth={2} className="mt-[1px] shrink-0 text-ink-2" aria-hidden="true" />}
      <p className="flex-1">{children}</p>
      {onClose && (
        <button type="button" onClick={onClose} className="press -m-1 rounded p-1 opacity-70 hover:opacity-100" aria-label="Dismiss">
          <X size={15} strokeWidth={2.25} />
        </button>
      )}
    </div>
  );
}

function Readout({ label, value, unit, sub, tone }) {
  return (
    <div className="p-4">
      <dt className="text-[12px] text-ink-3">{label}</dt>
      <dd className="mt-1 flex items-baseline gap-1.5">
        <span className={`num text-[26px] leading-none tracking-[-0.02em] ${tone ?? 'text-ink'}`}>{value}</span>
        {unit && <span className="num text-[12px] text-ink-4">{unit}</span>}
      </dd>
      {sub && <p className="mt-1.5 text-[12px] text-ink-4">{sub}</p>}
    </div>
  );
}

function paceStatus(status, live, targetWpm) {
  if (status === 'starting') return { label: 'Starting mic…', tone: 'idle' };
  if (status !== 'running') return { label: `Pacer ${targetWpm} wpm`, tone: 'idle' };
  if (live.pacer == null) return { label: 'Waiting for word 1', tone: 'idle' };
  const d = live.delta;
  if (d > 1.5) return { label: `Rushing +${d.toFixed(1)} words`, tone: 'drift' };
  if (d < -1.5) return { label: `Dragging −${Math.abs(d).toFixed(1)} words`, tone: 'drift' };
  return { label: 'On pace', tone: 'clean' };
}

export default function Stage({ lesson, settings, onSettings, onExit, onComplete, onNext, onDrill }) {
  const { words } = lesson;
  const lang = lesson.lang;
  const locale = LANGS[lang].locale;
  const { input, targetWpm, rate } = settings;
  const isDrill = Boolean(lesson.isDrill);

  const tts = useSpeechSynthesis(locale, settings.voice?.[lang]);

  const fallbackToKeys = useCallback(() => onSettings({ input: 'keys' }), [onSettings]);
  const engine = useSpeechPacer({ words, lang, locale, targetWpm, input, onFallback: fallbackToKeys });
  const { status } = engine;
  const running = status === 'running' || status === 'starting';

  // Live readouts sampled from the engine clock.
  const [live, setLive] = useState({ pacer: null, delta: 0, wpm: null, accuracy: null, elapsed: 0 });
  useEffect(() => {
    if (status === 'idle') setLive({ pacer: null, delta: 0, wpm: null, accuracy: null, elapsed: 0 });
    if (status !== 'running') return undefined;
    const id = setInterval(() => setLive(engine.sample()), 150);
    return () => clearInterval(id);
  }, [status, engine.sample]);

  // Save the finished run exactly once.
  const [record, setRecord] = useState(null);
  const savedFor = useRef(null);
  useEffect(() => {
    if (!engine.result || savedFor.current === engine.result) return;
    savedFor.current = engine.result;
    setRecord(isDrill ? null : onComplete(lesson.id, engine.result));
  }, [engine.result, isDrill, lesson.id, onComplete]);

  const startRun = useCallback(() => {
    tts.cancel();
    setRecord(null);
    engine.start();
  }, [engine, tts]);

  const toggleListen = useCallback(() => {
    if (tts.speaking) tts.cancel();
    else tts.speakWords(words, rate);
  }, [rate, tts, words]);

  const speakWord = useCallback(
    (i) => {
      if (running && input === 'mic') return; // never feed audio into a live mic
      tts.speakOne(words[i].core, rate);
    },
    [input, rate, running, tts, words],
  );

  // Keyboard: Space advances (or skips in mic mode), Enter starts, Esc stops, L listens.
  useEffect(() => {
    const typing = (el) =>
      el &&
      (el.tagName === 'SELECT' ||
        el.tagName === 'TEXTAREA' ||
        (el.tagName === 'INPUT' && el.type !== 'range') ||
        el.isContentEditable);

    const down = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (running) engine.press();
        else if (status === 'idle' && input === 'keys') {
          tts.cancel();
          engine.start();
          engine.press();
        }
      } else if (e.key === 'Enter') {
        if (e.target.closest?.('button, a, input, select')) return;
        if (!running) {
          e.preventDefault();
          startRun();
        }
      } else if (e.key === 'Escape') {
        if (running) engine.stop();
      } else if ((e.key === 'l' || e.key === 'L') && !running) {
        toggleListen();
      }
    };
    const up = (e) => {
      if (e.code !== 'Space' || typing(e.target)) return;
      e.preventDefault();
      engine.release();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [engine, input, running, startRun, status, toggleListen, tts]);

  // Stop audio when leaving the stage.
  useEffect(() => () => tts.cancel(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const active = Math.min(engine.cursor, words.length - 1);
  const activeWord = words[active];
  const pace = paceStatus(status, live, targetWpm);
  const fill = ((targetWpm - WPM_MIN) / (WPM_MAX - WPM_MIN)) * 100;
  const accuracyValue =
    input === 'keys' ? '—' : live.accuracy == null ? '—' : `${Math.round(live.accuracy * 100)}`;

  return (
    <main className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8">
      {/* Lesson header */}
      <div className="pt-6 pb-6">
        <div>
          <button
            type="button"
            onClick={onExit}
            className="press -ml-2 mb-4 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-medium text-ink-3 hover:text-ink"
          >
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            Lessons
          </button>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.025em] sm:text-[28px]">
            {isDrill ? (
              'Drill: tricky words'
            ) : (
              <>
                <span className="num mr-3 text-[18px] font-normal text-ink-4">{lesson.code}</span>
                {lesson.title}
              </>
            )}
          </h1>
          <p className="mt-1.5 font-serif text-[17px] text-ink-3 italic">
            <WithLiaisons text={lesson.focus} />
          </p>
          {lesson.tip && (
            <p className="mt-3 max-w-[55ch] text-[14px] leading-relaxed text-pretty text-ink-2">{lesson.tip}</p>
          )}
        </div>
      </div>

      {/* Control strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-hairline py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleListen}
            disabled={running || !tts.supported}
            className="press inline-flex h-9 items-center gap-2 rounded-lg border border-hairline bg-sheet px-3 text-[13px] font-semibold text-ink hover:border-rule disabled:opacity-45"
            title={tts.supported ? 'Hear a native reading first (L)' : 'Speech synthesis is not available in this browser'}
          >
            {tts.speaking ? (
              <Square size={13} strokeWidth={2.5} fill="currentColor" aria-hidden="true" />
            ) : (
              <Play size={14} strokeWidth={2.25} fill="currentColor" aria-hidden="true" />
            )}
            {tts.speaking ? 'Stop' : 'Listen first'}
          </button>
          <Segmented
            label="Playback speed"
            size="sm"
            value={rate}
            onChange={(v) => onSettings({ rate: v })}
            options={[
              { value: 0.75, label: '0.75×', title: 'Slow: syllable by syllable' },
              { value: 1, label: '1.0×', title: 'Natural exam pace' },
            ]}
          />
          {tts.options.length > 1 && (
            <select
              aria-label="Voice"
              value={tts.voice?.name ?? ''}
              onChange={(e) => onSettings({ voice: { ...settings.voice, [lang]: e.target.value } })}
              className="h-9 max-w-[180px] truncate rounded-lg border border-hairline bg-sheet px-2 text-[13px] text-ink-2"
            >
              {tts.options.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name.replace(/^(Microsoft|Google)\s/, '')}
                </option>
              ))}
            </select>
          )}
        </div>

        <label className="flex min-w-[220px] flex-1 items-center gap-3 sm:max-w-[320px]">
          <span className="text-[13px] font-medium whitespace-nowrap text-ink-3">Target</span>
          <input
            type="range"
            className="range"
            min={WPM_MIN}
            max={WPM_MAX}
            step={5}
            value={targetWpm}
            disabled={running}
            onChange={(e) => onSettings({ targetWpm: Number(e.target.value) })}
            style={{ '--fill': `${fill}%` }}
            aria-valuetext={`${targetWpm} words per minute`}
          />
          <span className="num w-[64px] text-right text-[13px] whitespace-nowrap text-ink">
            {targetWpm} <span className="text-ink-4">wpm</span>
          </span>
        </label>

        <Segmented
          label="Input"
          size="sm"
          value={input}
          disabled={running}
          onChange={(v) => onSettings({ input: v })}
          options={[
            {
              value: 'mic',
              label: 'Mic',
              icon: Mic,
              disabled: !recognitionSupported,
              title: recognitionSupported ? 'Speak: the cursor follows your voice' : 'Speech recognition is not available in this browser',
            },
            { value: 'keys', label: 'Spacebar', icon: Keyboard, title: 'Silent run: Space advances the cursor' },
          ]}
        />

        <div className="ml-auto">
          {running ? (
            <button
              type="button"
              onClick={engine.stop}
              className="press inline-flex h-10 items-center gap-2 rounded-lg border border-ink px-4 text-[14px] font-semibold text-ink hover:bg-shelf"
            >
              <Square size={13} strokeWidth={2.5} fill="currentColor" aria-hidden="true" />
              Stop
              <Kbd>Esc</Kbd>
            </button>
          ) : (
            <button
              type="button"
              onClick={startRun}
              className="press inline-flex h-10 items-center gap-2.5 rounded-lg bg-ink px-4 text-[14px] font-semibold text-paper hover:bg-ink-2"
            >
              {input === 'mic' ? <Mic size={15} strokeWidth={2.25} aria-hidden="true" /> : <Keyboard size={15} strokeWidth={2.25} aria-hidden="true" />}
              {status === 'done' ? 'Run again' : 'Start run'}
              <kbd className="num rounded border border-paper/25 px-1 text-[11px] text-paper/80">Enter</kbd>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-12 lg:gap-12">
        {/* Teleprompter */}
        <section className="lg:col-span-8" aria-label="Passage">
          {engine.error && (
            <Notice icon={MicOff} onClose={engine.dismissError}>
              {engine.error.message}
            </Notice>
          )}
          {tts.error && <Notice icon={VolumeX}>{tts.error}</Notice>}

          <div className="mb-6 flex items-center gap-4">
            <span className="hidden text-[12px] font-medium whitespace-nowrap text-ink-3 sm:inline">Pace</span>
            <div className="flex-1">
              <PaceTrack n={words.length} cursor={engine.cursor} status={status} sample={engine.sample} />
            </div>
            <span
              className={`w-[150px] shrink-0 text-right text-[12px] font-medium tabular-nums sm:w-[170px] whitespace-nowrap ${
                pace.tone === 'drift' ? 'text-drift-ink' : pace.tone === 'clean' ? 'text-clean-ink' : 'text-ink-3'
              }`}
              aria-live="polite"
            >
              {pace.label}
            </span>
          </div>

          <Teleprompter
            words={words}
            lang={lang}
            states={engine.states}
            cursor={engine.cursor}
            status={status}
            stalling={engine.stalling}
            speaking={tts.speaking}
            sample={engine.sample}
            onWordActivate={speakWord}
          />

          <div className="mt-6 flex min-h-6 items-center gap-2.5 text-[13px] text-ink-3">
            {status === 'running' && input === 'mic' ? (
              <>
                <span className={`h-2 w-2 rounded-full ${engine.listening ? 'live-dot bg-ink' : 'bg-rule'}`} aria-hidden="true" />
                <span className="font-medium text-ink-2">{engine.listening ? 'Listening' : 'Reconnecting…'}</span>
                {engine.heard && <span lang={lang} className="truncate font-serif text-[15px] text-ink-3 italic">“{engine.heard}”</span>}
              </>
            ) : status === 'running' ? (
              <span>
                Tap <Kbd>Space</Kbd> once per word as you mouth it, or hold it to glide at {targetWpm} wpm.
              </span>
            ) : status === 'idle' ? (
              <span>
                {input === 'mic' ? (
                  <>Press <Kbd>Enter</Kbd> and read aloud. Hover or click any word for its sounds.</>
                ) : (
                  <>Press <Kbd>Space</Kbd> to start a silent run. Pronunciation isn’t scored without the mic.</>
                )}
              </span>
            ) : null}
          </div>
        </section>

        {/* Rail */}
        <aside className="lg:col-span-4 lg:border-l lg:border-hairline lg:pl-10" aria-label="Feedback">
          {status === 'done' && engine.result ? (
            <Scorecard
              result={engine.result}
              words={words}
              record={record}
              isDrill={isDrill}
              onSpeakWord={(i) => tts.speakOne(words[i].core, rate)}
              onRetry={startRun}
              onDrill={() => onDrill(engine.result.tricky.map((t) => t.index))}
              onNext={onNext}
              onMap={onExit}
            />
          ) : (
            <div className="flex flex-col gap-8">
              <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-hairline [&>div:nth-child(-n+2)]:border-b [&>div:nth-child(odd)]:border-r [&>div]:border-hairline">
                <Readout
                  label="Live pace"
                  value={live.wpm ?? '—'}
                  unit={`/ ${targetWpm} wpm`}
                  tone={
                    live.wpm == null ? 'text-ink-4' : Math.abs(live.wpm / targetWpm - 1) > 0.25 ? 'text-drift-ink' : undefined
                  }
                />
                <Readout
                  label="Pronunciation"
                  value={accuracyValue}
                  unit={input === 'mic' && live.accuracy != null ? '%' : undefined}
                  sub={input === 'keys' ? 'Not measured' : undefined}
                  tone={accuracyValue === '—' ? 'text-ink-4' : undefined}
                />
                <Readout
                  label="Hesitations"
                  value={engine.hesitations}
                  sub="Pauses over 1.5 s"
                  tone={engine.hesitations ? 'text-drift-ink' : undefined}
                />
                <Readout label="Time" value={fmtClock(live.elapsed)} />
              </dl>

              <div>
                <h2 className="text-[12px] font-medium text-ink-3">
                  {status === 'running' ? 'Now saying' : 'First word'}
                </h2>
                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p lang={lang} className="font-serif text-[34px] leading-[1.1] text-ink">
                      {activeWord.core}
                    </p>
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      {activeWord.ipa && <span className="num text-[15px] text-ink-2">[{activeWord.ipa}]</span>}
                      <Syllables text={activeWord.syllables} className="text-[14px] text-ink-3" />
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakWord(active)}
                    disabled={!tts.supported || (running && input === 'mic')}
                    className="press mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-sheet text-ink hover:border-rule disabled:opacity-40"
                    aria-label={`Hear “${activeWord.core}”`}
                    title={running && input === 'mic' ? 'Audio is muted while the mic is listening' : 'Hear this word'}
                  >
                    <Volume2 size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-3 min-h-[3lh] text-[14px] leading-relaxed text-ink-2">
                  {activeWord.note || <span className="text-ink-4">No special rule for this word. Keep the rhythm even.</span>}
                </p>
              </div>

              <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 border-t border-hairline pt-5 text-[13px] text-ink-3">
                <dt><Kbd>Space</Kbd></dt>
                <dd>{input === 'mic' ? 'Skip a word you are stuck on' : 'Advance a word · hold to glide'}</dd>
                <dt><Kbd>Enter</Kbd></dt>
                <dd>Start the run</dd>
                <dt><Kbd>Esc</Kbd></dt>
                <dd>Stop without saving</dd>
                <dt><Kbd>L</Kbd></dt>
                <dd>Listen first</dd>
              </dl>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
