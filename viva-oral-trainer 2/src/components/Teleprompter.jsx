import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const DRIFT_WORDS = 1.5;
/**
 * On pace = the pacer is somewhere inside the word you're on (it runs up to one
 * word ahead between recognised words). Then the two cursors lock together.
 */
export const isMerged = (delta) => delta > -1.25 && delta < 0.75;

/** Spoken syllables with the stressed one (marked ˈ) set in bold. */
export function Syllables({ text, className = '' }) {
  return (
    <span className={className}>
      {text.split('·').map((part, i, arr) => {
        const stressed = part.startsWith('ˈ');
        const clean = part.replace('ˈ', '');
        return (
          <Fragment key={i}>
            <span className={stressed ? 'font-bold text-ink' : undefined}>{clean}</span>
            {i < arr.length - 1 && <span className="px-[1px] text-ink-4">·</span>}
          </Fragment>
        );
      })}
    </span>
  );
}

/** Render a focus string, drawing "‿" as the same liaison arc used in the passage. */
export function WithLiaisons({ text }) {
  return text.split('‿').map((part, i, arr) => (
    <Fragment key={i}>
      {part}
      {i < arr.length - 1 && <Liaison />}
    </Fragment>
  ));
}

function Liaison() {
  return (
    <svg className="liaison" viewBox="0 0 20 9" aria-label="liaison" role="img">
      <path d="M2 1.5 C5 9.5 15 9.5 18 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function splitPunct(display, core) {
  const at = display.indexOf(core);
  if (at === -1 || !core) return ['', display, ''];
  return [display.slice(0, at), core, display.slice(at + core.length)];
}

const STATE_LABEL = {
  clean: 'clean',
  hesitant: 'hesitation before this word',
  missed: 'missed',
};

function WordTooltip({ tip, words }) {
  const w = tip ? words[tip.index] : null;
  if (!tip || !w) return null;
  const width = 280;
  const cx = Math.min(Math.max(tip.rect.left + tip.rect.width / 2, width / 2 + 12), window.innerWidth - width / 2 - 12);
  return (
    <div
      className="pointer-events-none fixed z-50"
      style={{ left: cx, top: tip.rect.top - 10, transform: 'translate(-50%, -100%)' }}
    >
      <div
        role="tooltip"
        data-open={tip.open}
        data-instant={tip.instant}
        className="tooltip w-max max-w-[280px] rounded-lg border border-hairline bg-sheet px-3.5 py-3 shadow-[0_6px_20px_-8px_rgba(24,24,27,0.25),0_1px_2px_rgba(24,24,27,0.06)]"
      >
        <div className="flex items-baseline gap-3">
          <span className="font-serif text-[20px] leading-none text-ink">{w.core}</span>
          {w.ipa && <span className="num text-[13px] text-ink-2">[{w.ipa}]</span>}
        </div>
        <Syllables text={w.syllables} className="mt-1.5 block text-[13px] text-ink-3" />
        {w.note && <p className="mt-2 text-[13px] leading-snug text-ink-2">{w.note}</p>}
      </div>
    </div>
  );
}

/**
 * Passage with two cursors:
 *  - ink cursor (under the text) snaps to the word you are on;
 *  - pacer bar (over the text) glides at target pace.
 */
export default function Teleprompter({
  words,
  lang,
  states,
  cursor,
  status,
  stalling,
  speaking,
  sample,
  onWordActivate,
}) {
  const boxRef = useRef(null);
  const wordRefs = useRef([]);
  const tagRef = useRef(null);
  const pacerRef = useRef(null);
  const [layout, setLayout] = useState([]);
  const [tagWidth, setTagWidth] = useState(0);
  const [boxWidth, setBoxWidth] = useState(0);
  const lastLine = useRef(null);
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;

  const measure = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const b = box.getBoundingClientRect();
    let line = -1;
    let lastY = null;
    const next = wordRefs.current.slice(0, words.length).map((el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const y = r.top - b.top;
      if (lastY == null || Math.abs(y - lastY) > 4) {
        line += 1;
        lastY = y;
      }
      return { x: r.left - b.left, y, w: r.width, h: r.height, line };
    });
    setLayout(next);
    setBoxWidth(b.width);
  }, [words]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [measure]);

  const n = words.length;
  const showCursor = status !== 'done' && layout.length === n;
  const active = Math.min(cursor, n - 1);
  const pos = layout[active];
  const activeWord = words[active];

  useLayoutEffect(() => {
    if (tagRef.current) setTagWidth(tagRef.current.offsetWidth);
  }, [active, words]);

  const snap = pos ? lastLine.current != null && lastLine.current !== pos.line : false;
  useEffect(() => {
    if (pos) lastLine.current = pos.line;
  });

  // Pacer bar: driven per frame from the engine's clock, never through React state.
  useEffect(() => {
    const el = pacerRef.current;
    if (!el) return undefined;
    if (status !== 'running' || layout.length !== n) {
      el.style.opacity = '0';
      return undefined;
    }
    let raf;
    const tick = () => {
      const s = sample();
      if (s.pacer == null) {
        el.style.opacity = '0';
      } else {
        const p = Math.min(s.pacer, n);
        const i = Math.min(Math.floor(p), n - 1);
        const f = p >= n ? 1 : p - i;
        const a = layout[i];
        const b = layout[i + 1];
        let x;
        let w;
        if (p >= n) {
          x = a.x;
          w = a.w;
        } else if (b && b.line === a.line) {
          x = a.x + (b.x - a.x) * f;
          w = a.w + (b.w - a.w) * f;
        } else {
          x = a.x + a.w * f * 0.6;
          w = a.w * (1 - f * 0.6);
        }
        let y = a.y;
        const merged = p < n && isMerged(s.delta);
        if (merged) {
          // On pace: lock onto the word you are saying, bracketing it with the ink cursor.
          const c = layout[Math.min(cursorRef.current, n - 1)];
          x = c.x;
          w = c.w;
          y = c.y;
        }
        el.style.opacity = '1';
        el.style.transform = `translate3d(${x}px, ${y - 5}px, 0) scaleX(${w / 100})`;
        el.dataset.drift = Math.abs(s.delta) > DRIFT_WORDS ? 'true' : 'false';
        el.dataset.merge = merged ? 'true' : 'false';
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, layout, n, sample]);

  // Hover / tap tooltips: delayed on first hover, instant while moving between words.
  const [tip, setTip] = useState(null);
  const tipTimer = useRef(null);
  const lastClose = useRef(0);

  const openTip = (index, el, immediate) => {
    clearTimeout(tipTimer.current);
    const rect = el.getBoundingClientRect();
    const instant = immediate || (tip?.open ?? false) || performance.now() - lastClose.current < 400;
    if (instant) {
      setTip({ index, rect, open: true, instant: tip?.open ?? false });
    } else {
      tipTimer.current = setTimeout(() => setTip({ index, rect, open: true, instant: false }), 260);
    }
  };
  const closeTip = () => {
    clearTimeout(tipTimer.current);
    if (tip?.open) lastClose.current = performance.now();
    setTip((t) => (t ? { ...t, open: false, instant: false } : t));
  };
  useEffect(() => () => clearTimeout(tipTimer.current), []);
  useEffect(() => {
    const close = () => setTip((t) => (t ? { ...t, open: false } : t));
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, []);

  const tagX = pos ? Math.max(0, Math.min(pos.x, boxWidth - tagWidth)) : 0;

  return (
    <div className="relative">
      <div ref={boxRef} className="relative">
        <p
          lang={lang}
          className="font-serif text-[1.5rem] leading-[2.6] text-ink [font-optical-sizing:auto] sm:text-[1.875rem] sm:leading-[2.5] lg:text-[2.125rem]"
        >
          {words.map((w, i) => {
            const [lead, core, trail] = splitPunct(w.display, w.core);
            const state = states[i] ?? 'pending';
            const spoken =
              speaking && (speaking.word != null ? speaking.word === i : speaking.sentence === w.sentence);
            return (
              <Fragment key={`${w.i}-${w.core}`}>
                {lead}
                <span
                  ref={(el) => (wordRefs.current[i] = el)}
                  className="word"
                  data-state={state}
                  data-spoken={spoken ? 'true' : undefined}
                  aria-label={state !== 'pending' ? `${w.core}, ${STATE_LABEL[state]}` : undefined}
                  onMouseEnter={(e) => openTip(i, e.currentTarget, false)}
                  onMouseLeave={closeTip}
                  onClick={(e) => {
                    openTip(i, e.currentTarget, true);
                    onWordActivate?.(i);
                  }}
                >
                  {core}
                </span>
                {trail}
                {w.liaisonNext ? <Liaison /> : i < n - 1 ? ' ' : null}
              </Fragment>
            );
          })}
        </p>

        {/* Pacer: rides above the line at target pace */}
        <div
          ref={pacerRef}
          aria-hidden="true"
          className="pacer pointer-events-none absolute top-0 left-0 h-[2px] w-[100px] origin-left rounded-full opacity-0"
        />

        {showCursor && pos && (
          <>
            <div
              aria-hidden="true"
              className="ink-cursor pointer-events-none absolute top-0 left-0 h-[3px] w-[100px] origin-left rounded-full bg-ink"
              data-snap={snap}
              data-stall={stalling && status === 'running'}
              style={{ transform: `translate3d(${pos.x}px, ${pos.y + pos.h + 2}px, 0) scaleX(${pos.w / 100})` }}
            />
            <div
              ref={tagRef}
              className="lens-tag pointer-events-none absolute top-0 left-0 flex items-baseline gap-2.5 whitespace-nowrap"
              data-snap={snap}
              style={{ transform: `translate3d(${tagX}px, ${pos.y + pos.h + 9}px, 0)` }}
            >
              {activeWord.ipa && (
                <span className="num text-[13px] leading-none text-ink-2">[{activeWord.ipa}]</span>
              )}
              <Syllables text={activeWord.syllables} className="text-[12px] leading-none text-ink-3" />
            </div>
          </>
        )}
      </div>

      <WordTooltip tip={tip} words={words} />
    </div>
  );
}
