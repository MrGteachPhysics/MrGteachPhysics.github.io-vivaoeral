import { ArrowRight, Map as MapIcon, RotateCcw, Target, Volume2 } from 'lucide-react';
import Stars from './Stars.jsx';

const VERDICT = {
  3: 'Exam-ready',
  2: 'Nearly there',
  1: 'Keep going',
  0: 'Not yet',
};

function fmtTime(ms) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function Row({ label, value, detail, best, tone }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-hairline py-3 first:border-t-0">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="text-right">
        <span className={`num text-[17px] ${tone ?? 'text-ink'}`}>{value}</span>
        {best && (
          <span className="ml-2 rounded bg-clean-wash px-1.5 py-0.5 align-[2px] text-[11px] font-semibold text-clean-ink">
            Best
          </span>
        )}
        {detail && <span className="mt-0.5 block text-[12px] text-ink-4">{detail}</span>}
      </dd>
    </div>
  );
}

export default function Scorecard({
  result,
  words,
  record,
  isDrill,
  onSpeakWord,
  onRetry,
  onDrill,
  onNext,
  onMap,
}) {
  const { stars, accuracy, avgWpm, targetWpm, hesitations, durationMs, tricky, input } = result;
  const ratio = targetWpm ? avgWpm / targetWpm : 0;
  const paceNote =
    !avgWpm ? 'Not enough words to time'
    : ratio > 1.25 ? `Rushing: ${Math.round((ratio - 1) * 100)}% over target`
    : ratio < 0.85 ? `Dragging: ${Math.round((1 - ratio) * 100)}% under target`
    : `On pace with ${targetWpm} wpm`;
  const paceTone = !avgWpm || (ratio >= 0.85 && ratio <= 1.25) ? 'text-ink' : 'text-drift-ink';

  return (
    <section aria-labelledby="score-title" className="arrive">
      <div className="flex items-center justify-between gap-4">
        <h2 id="score-title" className="text-[20px] font-bold tracking-[-0.02em]">
          {isDrill ? 'Drill complete' : VERDICT[stars]}
        </h2>
        {!isDrill && <Stars count={stars} size={22} award />}
      </div>
      {input === 'keys' && (
        <p className="mt-1.5 text-[13px] leading-snug text-ink-3">
          Spacebar run: pace only. Speak it with the mic to earn more than one star.
        </p>
      )}

      <dl className="mt-4">
        <Row
          label="Pronunciation"
          value={accuracy == null ? 'Not measured' : `${Math.round(accuracy * 100)}%`}
          detail={accuracy == null ? null : `${result.total - result.missed} of ${result.total} words recognised`}
          best={!isDrill && record?.accuracy}
          tone={accuracy == null ? 'text-ink-4 !text-[14px]' : accuracy < 0.75 ? 'text-miss-ink' : undefined}
        />
        <Row
          label="Average pace"
          value={avgWpm ? `${avgWpm} wpm` : '—'}
          detail={paceNote}
          best={!isDrill && record?.wpm}
          tone={paceTone}
        />
        <Row
          label="Hesitations"
          value={hesitations}
          detail="Pauses longer than 1.5 s"
          tone={hesitations > 1 ? 'text-drift-ink' : undefined}
        />
        <Row label="Time" value={fmtTime(durationMs)} />
      </dl>

      <div className="mt-5 border-t border-hairline pt-4">
        <h3 className="text-[13px] font-semibold text-ink">
          {tricky.length ? `Words to retry (${tricky.length})` : 'No words to retry'}
        </h3>
        {tricky.length > 0 ? (
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {tricky.map(({ index, state, heard }) => {
              const w = words[index];
              return (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => onSpeakWord(index)}
                    title={`Hear “${w.core}”${w.ipa ? ` [${w.ipa}]` : ''}${heard ? ` · recogniser heard “${heard}”` : ''}`}
                    className={`press inline-flex items-center gap-1.5 rounded-md border px-2 py-1 ${
                      state === 'missed'
                        ? 'border-miss/30 bg-miss-wash text-miss-ink'
                        : 'border-drift/35 bg-drift-wash text-drift-ink'
                    }`}
                  >
                    <span className="font-serif text-[16px] leading-tight">{w.core}</span>
                    {heard && (
                      <span className="text-[12px] leading-tight opacity-75">
                        heard <span className="font-serif italic">“{heard}”</span>
                      </span>
                    )}
                    <Volume2 size={13} strokeWidth={2} aria-hidden="true" className="opacity-70" />
                    <span className="sr-only">{state === 'missed' ? 'missed' : 'hesitated'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-1 text-[13px] text-ink-3">Every word landed cleanly.</p>
        )}
        {tricky.some((t) => t.heard) && (
          <p className="mt-2.5 text-[12px] leading-snug text-ink-3">
            “Heard” is what the speech recogniser wrote. If it’s a homophone or close spelling, your pronunciation may
            have been fine: listen to the word and compare.
          </p>
        )}
        {tricky.length > 0 && (
          <p className="mt-2.5 flex gap-4 text-[12px] text-ink-3">
            {tricky.some((t) => t.state === 'missed') && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-miss" aria-hidden="true" /> missed
              </span>
            )}
            {tricky.some((t) => t.state === 'hesitant') && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-drift" aria-hidden="true" /> hesitated
              </span>
            )}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-2">
        {onNext && stars > 0 && !isDrill ? (
          <button
            type="button"
            onClick={onNext}
            className="press inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-[14px] font-semibold text-paper hover:bg-ink-2"
          >
            Next lesson
            <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
          </button>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRetry}
            className={`press inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-[13px] font-semibold ${
              onNext && stars > 0 && !isDrill
                ? 'border border-hairline bg-sheet text-ink hover:border-rule'
                : 'bg-ink text-paper hover:bg-ink-2'
            }`}
          >
            <RotateCcw size={14} strokeWidth={2.25} aria-hidden="true" />
            Run again
          </button>
          <button
            type="button"
            onClick={onDrill}
            disabled={!tricky.length}
            className="press inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-hairline bg-sheet px-3 text-[13px] font-semibold text-ink hover:border-rule disabled:opacity-45"
          >
            <Target size={14} strokeWidth={2.25} aria-hidden="true" />
            Drill tricky words
          </button>
        </div>
        <button
          type="button"
          onClick={onMap}
          className="press inline-flex h-9 items-center justify-center gap-2 rounded-lg text-[13px] font-medium text-ink-3 hover:text-ink"
        >
          <MapIcon size={14} strokeWidth={2} aria-hidden="true" />
          Lesson map
        </button>
      </div>
    </section>
  );
}
