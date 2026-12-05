// Scoring rules and localStorage persistence.

const PROGRESS_KEY = 'viva.progress.v1';
const SETTINGS_KEY = 'viva.settings.v1';

export const HESITATION_MS = 1500;
export const WPM_MIN = 90;
export const WPM_MAX = 160;

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback; // private mode, quota, or blocked storage in a sandbox
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: progress lives for this session only */
  }
}

export const DEFAULT_SETTINGS = {
  lang: 'fr',
  targetWpm: 120,
  input: 'mic', // 'mic' | 'keys'
  rate: 1, // 0.75 | 1
  voice: { fr: null, es: null },
};

export function loadSettings() {
  return read(SETTINGS_KEY, DEFAULT_SETTINGS);
}
export function saveSettings(settings) {
  write(SETTINGS_KEY, settings);
}

export function loadProgress() {
  return read(PROGRESS_KEY, {});
}
export function saveProgress(progress) {
  write(PROGRESS_KEY, progress);
}

/**
 * Stars for a finished run.
 * Spoken runs: accuracy, pace and hesitations all count.
 * Silent (Spacebar) runs measure pace only and are capped at one star.
 */
export function scoreRun({ input, accuracy, avgWpm, targetWpm, hesitations }) {
  const ratio = avgWpm && targetWpm ? avgWpm / targetWpm : 0;
  if (input === 'keys') {
    return ratio >= 0.7 && ratio <= 1.4 && hesitations <= 2 ? 1 : 0;
  }
  if (accuracy >= 0.9 && ratio >= 0.85 && ratio <= 1.25 && hesitations <= 1) return 3;
  if (accuracy >= 0.75 && ratio >= 0.7 && ratio <= 1.4 && hesitations <= 3) return 2;
  if (accuracy >= 0.5) return 1;
  return 0;
}

/** Merge a run into stored progress; returns { progress, record } */
export function recordRun(progress, lessonId, run) {
  const prev = progress[lessonId] ?? { stars: 0, bestWpm: 0, bestAccuracy: null, runs: 0 };
  const next = {
    stars: Math.max(prev.stars, run.stars),
    bestWpm: run.stars > 0 ? Math.max(prev.bestWpm, run.avgWpm) : prev.bestWpm,
    bestAccuracy:
      run.accuracy == null
        ? prev.bestAccuracy
        : Math.max(prev.bestAccuracy ?? 0, run.accuracy),
    runs: prev.runs + 1,
  };
  const record = {
    stars: run.stars > prev.stars,
    wpm: run.stars > 0 && run.avgWpm > prev.bestWpm && prev.runs > 0,
    accuracy:
      run.accuracy != null && prev.bestAccuracy != null && run.accuracy > prev.bestAccuracy,
  };
  return { progress: { ...progress, [lessonId]: next }, record };
}

export function isUnlocked(lessons, index, progress) {
  if (index === 0) return true;
  return (progress[lessons[index - 1].id]?.stars ?? 0) > 0;
}

export function nextLessonIndex(lessons, progress) {
  const firstUnstarred = lessons.findIndex((l) => !(progress[l.id]?.stars > 0));
  return firstUnstarred === -1 ? lessons.length - 1 : firstUnstarred;
}
