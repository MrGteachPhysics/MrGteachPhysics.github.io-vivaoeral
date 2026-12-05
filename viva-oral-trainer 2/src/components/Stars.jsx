const STAR =
  'M12 2.6l2.82 5.72 6.31.92-4.57 4.45 1.08 6.29L12 17.01l-5.64 2.97 1.08-6.29L2.87 9.24l6.31-.92L12 2.6z';

/** 1–3 star mastery. `award` staggers the earned stars in (scorecard only). */
export default function Stars({ count = 0, size = 14, award = false, className = '' }) {
  const delays = [0, 70, 150];
  return (
    <span
      className={`inline-flex items-center gap-[3px] ${className}`}
      role="img"
      aria-label={`${count} of 3 stars`}
    >
      {[0, 1, 2].map((i) => {
        const filled = i < count;
        return (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={filled && award ? 'star-pop' : undefined}
            style={filled && award ? { animationDelay: `${delays[i]}ms` } : undefined}
          >
            <path
              d={STAR}
              fill={filled ? 'var(--color-ink)' : 'none'}
              stroke={filled ? 'var(--color-ink)' : 'var(--color-rule)'}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </span>
  );
}

export function StarIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={STAR} fill="var(--color-ink)" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
