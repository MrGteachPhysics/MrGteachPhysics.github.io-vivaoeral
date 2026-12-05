import Segmented from './Segmented.jsx';
import { StarIcon } from './Stars.jsx';
import { LANGS } from '../data/index.js';

export default function TopBar({ lang, onLang, stars, maxStars, onHome, locked }) {
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-paper">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-5 sm:px-8">
        <button
          type="button"
          onClick={onHome}
          className="press -ml-1.5 flex items-baseline gap-2 rounded-md px-1.5 py-1"
          aria-label="Viva — back to lessons"
        >
          <span className="text-[19px] font-extrabold tracking-[-0.03em]">Viva</span>
          <span className="hidden text-[13px] font-medium text-ink-3 sm:inline">Oral exam trainer</span>
        </button>

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <Segmented
            label="Language"
            size="sm"
            value={lang}
            onChange={onLang}
            disabled={locked}
            options={Object.values(LANGS).map((l) => ({
              value: l.code,
              label: l.name,
              title: locked ? 'Finish or stop the run to switch language' : `${l.native} · ${l.locale}`,
            }))}
          />
          <div className="hidden items-center gap-2 sm:flex" title="Stars earned in this language">
            <StarIcon size={13} />
            <span className="num text-[13px] text-ink-2">
              {stars}
              <span className="text-ink-4">/{maxStars}</span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
