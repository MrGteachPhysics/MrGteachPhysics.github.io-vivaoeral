import { ArrowRight, Lock } from 'lucide-react';
import Stars from './Stars.jsx';
import { WithLiaisons } from './Teleprompter.jsx';
import { LANGS } from '../data/index.js';
import { isUnlocked, nextLessonIndex } from '../lib/progress.js';

function preview(text, max = 64) {
  const plain = text.replace(/_/g, ' ');
  if (plain.length <= max) return plain;
  return `${plain.slice(0, plain.lastIndexOf(' ', max))}…`;
}

function LessonTile({ lesson, record, unlocked, isNext, prevCode, onOpen }) {
  const stars = record?.stars ?? 0;
  return (
    <button
      type="button"
      disabled={!unlocked}
      onClick={() => onOpen(lesson.id)}
      aria-label={`${lesson.code} ${lesson.title}${unlocked ? '' : ' (locked)'}`}
      className={`press group relative flex min-h-[208px] flex-col gap-3 p-5 text-left transition-colors duration-150 disabled:cursor-not-allowed ${
        isNext
          ? 'z-10 bg-sheet shadow-[inset_0_0_0_1.5px_var(--color-ink)]'
          : 'bg-paper enabled:hover:bg-sheet'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`num text-[12px] ${unlocked ? 'text-ink-3' : 'text-ink-4'}`}>{lesson.code}</span>
        {unlocked ? (
          <Stars count={stars} size={14} />
        ) : (
          <Lock size={14} strokeWidth={2} className="text-ink-4" aria-hidden="true" />
        )}
      </div>

      <div>
        <h3 className={`text-[16px] leading-snug font-semibold tracking-[-0.01em] ${unlocked ? 'text-ink' : 'text-ink-2'}`}>
          {lesson.title}
        </h3>
        <p className="mt-1 font-serif text-[15px] leading-snug text-ink-3 italic">
          <WithLiaisons text={lesson.focus} />
        </p>
      </div>

      <p
        lang={lesson.lang}
        className={`font-serif text-[16px] leading-[1.45] ${unlocked ? 'text-ink-2' : 'text-ink-3'}`}
      >
        {preview(lesson.text)}
      </p>

      <div className="mt-auto flex items-center justify-between pt-1 text-[12px]">
        {!unlocked ? (
          <span className="inline-flex items-center gap-1.5 text-ink-3">Earn a star in {prevCode} to unlock</span>
        ) : record?.runs ? (
          <span className="num text-ink-3">
            {record.bestWpm ? `${record.bestWpm} wpm` : '— wpm'}
            <span className="px-1.5 text-rule">/</span>
            {record.bestAccuracy != null ? `${Math.round(record.bestAccuracy * 100)}%` : '—'}
          </span>
        ) : (
          <span className="text-ink-4">Not attempted</span>
        )}
        {isNext && (
          <span className="inline-flex items-center gap-1 rounded-md bg-ink px-2 py-1 text-[12px] font-semibold text-paper">
            Start
            <ArrowRight size={13} strokeWidth={2.25} aria-hidden="true" />
          </span>
        )}
      </div>
    </button>
  );
}

export default function LessonMap({ lang, curriculum, progress, onOpen }) {
  const { tiers, lessons } = curriculum;
  const nextIdx = nextLessonIndex(lessons, progress);
  const next = lessons[nextIdx];
  const totalStars = lessons.reduce((s, l) => s + (progress[l.id]?.stars ?? 0), 0);
  const mastered = lessons.filter((l) => progress[l.id]?.stars === 3).length;
  const bestWpm = Math.max(0, ...lessons.map((l) => progress[l.id]?.bestWpm ?? 0));
  const langInfo = LANGS[lang];

  return (
    <main className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8">
      <section className="flex flex-col gap-6 pt-10 pb-10 md:flex-row md:items-end md:justify-between">
        <div className="max-w-[560px]">
          <h1 className="text-[30px] leading-[1.1] font-bold tracking-[-0.025em] sm:text-[34px]">
            {langInfo.name} oral practice
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-3">
            Read each passage aloud at your target pace. The cursor follows your voice; a star unlocks the next
            lesson. No mic? Hold <kbd className="num rounded border border-hairline bg-sheet px-1 text-[12px] text-ink-2">Space</kbd> to
            run it silently.
          </p>
          <p className="mt-4 text-[13px] text-ink-3">
            <span className="tabular-nums text-ink">{totalStars}</span> of {lessons.length * 3} stars
            <span className="px-2 text-rule">·</span>
            <span className="tabular-nums text-ink">{mastered}</span> mastered
            {bestWpm > 0 && (
              <>
                <span className="px-2 text-rule">·</span>
                best pace <span className="tabular-nums text-ink">{bestWpm} wpm</span>
              </>
            )}
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={() => onOpen(next.id)}
            className="press inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-4 text-[14px] font-semibold text-paper hover:bg-ink-2"
          >
            Continue: {next.code} {next.title}
            <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="flex flex-col gap-12">
        {tiers.map((tier) => {
          const tierLessons = lessons.filter((l) => l.tier === tier.tier);
          const tierStars = tierLessons.reduce((s, l) => s + (progress[l.id]?.stars ?? 0), 0);
          return (
            <section key={tier.tier} aria-labelledby={`tier-${lang}-${tier.tier}`}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <div className="flex items-baseline gap-3">
                  <h2
                    id={`tier-${lang}-${tier.tier}`}
                    className="text-[18px] font-semibold tracking-[-0.015em]"
                  >
                    <span className="mr-2.5 font-medium text-ink-4">Tier {tier.tier}</span>
                    {tier.name}
                  </h2>
                </div>
                <span className="text-[12px] text-ink-3 tabular-nums">
                  {tierStars}/{tierLessons.length * 3} stars
                </span>
              </div>
              <p className="-mt-2 mb-5 max-w-[640px] text-[14px] leading-relaxed text-ink-3">{tier.blurb}</p>
              <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
                {tierLessons.map((lesson) => (
                  <LessonTile
                    key={lesson.id}
                    lesson={lesson}
                    record={progress[lesson.id]}
                    unlocked={isUnlocked(lessons, lesson.index, progress)}
                    isNext={lesson.index === nextIdx}
                    prevCode={lessons[lesson.index - 1]?.code}
                    onOpen={onOpen}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
