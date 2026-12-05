import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Segmented control with a thumb that slides to the selected option.
 * options: [{ value, label, icon?, disabled?, title? }]
 */
export default function Segmented({ label, options, value, onChange, size = 'md', disabled = false }) {
  const refs = useRef({});
  const [thumb, setThumb] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[value];
      if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    Object.values(refs.current).forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [value, options]);

  const pad = size === 'sm' ? 'h-8 px-2.5 text-[13px]' : 'h-9 px-3.5 text-sm';

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`relative inline-flex rounded-lg border border-hairline bg-shelf p-0.5 ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      {thumb && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 bottom-0.5 left-0 rounded-md bg-sheet shadow-[0_1px_2px_rgba(24,24,27,0.08),0_0_0_1px_rgba(24,24,27,0.06)] transition-transform duration-[180ms] ease-[var(--ease-out)] motion-reduce:transition-none"
          style={{ width: thumb.w, transform: `translateX(${thumb.x - 2}px)` }}
        />
      )}
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            ref={(el) => (refs.current[opt.value] = el)}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled || opt.disabled}
            title={opt.title}
            onClick={() => onChange(opt.value)}
            className={`press relative z-10 inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap ${pad} ${
              active ? 'text-ink' : 'text-ink-3 hover:text-ink'
            } disabled:hover:text-ink-3`}
          >
            {Icon && <Icon size={size === 'sm' ? 14 : 15} strokeWidth={2} aria-hidden="true" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
