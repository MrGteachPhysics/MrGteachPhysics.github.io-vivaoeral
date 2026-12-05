import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import LessonMap from './components/LessonMap.jsx';
import Stage from './components/Stage.jsx';
import { CURRICULUM, findLesson } from './data/index.js';
import { recognitionSupported } from './hooks/useSpeechPacer.js';
import {
  isUnlocked,
  loadProgress,
  loadSettings,
  recordRun,
  saveProgress,
  saveSettings,
} from './lib/progress.js';

function initialSettings() {
  const s = loadSettings();
  // No recogniser in this browser: start in Spacebar mode rather than failing on first run.
  return recognitionSupported ? s : { ...s, input: 'keys' };
}

/** Drill: just the tricky words, each spoken as its own phrase. */
function buildDrill(lesson, indices) {
  const words = indices.map((idx, k) => {
    const w = lesson.words[idx];
    return {
      ...w,
      i: k,
      sentence: k,
      display: w.core,
      liaisonNext: false,
      note: w.note.replace(/^Liaison:[^.]*\.\s*/, ''),
    };
  });
  return {
    ...lesson,
    id: `${lesson.id}:drill`,
    title: 'Drill: tricky words',
    focus: lesson.title,
    tip: 'Say each word cleanly. Hover any word for its sounds.',
    isDrill: true,
    words,
  };
}

export default function App() {
  const [settings, setSettings] = useState(initialSettings);
  const [progress, setProgress] = useState(loadProgress);
  const [view, setView] = useState({ name: 'map' });

  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveProgress(progress), [progress]);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);

  const lang = settings.lang;
  const curriculum = CURRICULUM[lang];
  const stars = curriculum.lessons.reduce((s, l) => s + (progress[l.id]?.stars ?? 0), 0);

  const lesson = useMemo(() => {
    if (view.name !== 'stage') return null;
    const base = findLesson(view.lessonId);
    if (!base) return null;
    return view.drill ? buildDrill(base, view.drill) : base;
  }, [view]);

  const openLesson = useCallback((id) => {
    setView({ name: 'stage', lessonId: id });
    window.scrollTo({ top: 0 });
  }, []);

  const toMap = useCallback(() => {
    setView({ name: 'map' });
    window.scrollTo({ top: 0 });
  }, []);

  // Read synchronously so the scorecard learns about new bests in the same tick.
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const onComplete = useCallback((lessonId, result) => {
    const out = recordRun(progressRef.current, lessonId, result);
    progressRef.current = out.progress;
    setProgress(out.progress);
    return out.record;
  }, []);

  // Next lesson exists and is unlocked (evaluated after this run was recorded).
  const nextLesson = useMemo(() => {
    if (!lesson || lesson.isDrill) return null;
    const list = CURRICULUM[lesson.lang].lessons;
    const next = list[lesson.index + 1];
    return next && isUnlocked(list, next.index, progress) ? next : null;
  }, [lesson, progress]);

  const switchLang = useCallback(
    (code) => {
      updateSettings({ lang: code });
      setView({ name: 'map' });
    },
    [updateSettings],
  );

  return (
    <div className="min-h-dvh">
      <TopBar
        lang={lang}
        onLang={switchLang}
        stars={stars}
        maxStars={curriculum.lessons.length * 3}
        onHome={toMap}
      />
      {view.name === 'stage' && lesson ? (
        <Stage
          key={lesson.id + (view.drill ? view.drill.join(',') : '')}
          lesson={lesson}
          settings={settings}
          onSettings={updateSettings}
          onExit={toMap}
          onComplete={onComplete}
          onNext={nextLesson ? () => openLesson(nextLesson.id) : null}
          onDrill={(indices) =>
            indices.length && setView({ name: 'stage', lessonId: view.lessonId, drill: indices })
          }
        />
      ) : (
        <LessonMap lang={lang} curriculum={curriculum} progress={progress} onOpen={openLesson} />
      )}
    </div>
  );
}
