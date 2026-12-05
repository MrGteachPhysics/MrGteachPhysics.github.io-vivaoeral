import { useEffect, useRef } from 'react';
import { isMerged } from './Teleprompter.jsx';

/** Horizontal pacemaker: your progress (ink) against the pacer (tick) across the passage. */
export default function PaceTrack({ n, cursor, status, sample }) {
  const trackRef = useRef(null);
  const tickRef = useRef(null);
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;

  useEffect(() => {
    const track = trackRef.current;
    const tick = tickRef.current;
    if (!track || !tick) return undefined;
    if (status !== 'running') {
      tick.style.opacity = '0';
      return undefined;
    }
    let raf;
    const loop = () => {
      const s = sample();
      if (s.pacer == null) {
        tick.style.opacity = '0';
      } else {
        const width = track.clientWidth;
        tick.style.opacity = '1';
        const merged = s.pacer < n && isMerged(s.delta);
        const at = merged ? cursorRef.current : Math.min(s.pacer, n);
        tick.style.transform = `translate3d(${(at / n) * width - 1}px, 0, 0)`;
        tick.dataset.drift = Math.abs(s.delta) > 1.5 ? 'true' : 'false';
        tick.dataset.merge = merged ? 'true' : 'false';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status, n, sample]);

  return (
    <div ref={trackRef} className="relative h-4" aria-hidden="true">
      <div className="absolute top-1/2 left-0 h-[2px] w-full -translate-y-1/2 rounded-full bg-hairline" />
      <div
        className="absolute top-1/2 left-0 h-[2px] w-full origin-left -translate-y-1/2 rounded-full bg-ink transition-transform duration-[140ms] ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{ transform: `translateY(-50%) scaleX(${n ? cursor / n : 0})` }}
      />
      <div ref={tickRef} className="pace-tick absolute top-0 left-0 h-4 w-[2px] rounded-full opacity-0" />
    </div>
  );
}
