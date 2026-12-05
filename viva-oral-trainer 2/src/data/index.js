import { frLessons, frLexicon, frLiaison, frTiers } from './fr.js';
import { esLessons, esLexicon, esTiers } from './es.js';
import { tokenize } from '../lib/text.js';

export const LANGS = {
  fr: { code: 'fr', locale: 'fr-FR', name: 'French', native: 'Français' },
  es: { code: 'es', locale: 'es-ES', name: 'Spanish', native: 'Español' },
};

const LEXICON = { fr: frLexicon, es: esLexicon };
const LIAISON = { fr: frLiaison, es: {} };

/** Phonetic details for one token: { ipa, syllables, note } */
export function annotate(lang, token, next) {
  const entry = LEXICON[lang][token.key];
  const [ipa, syl, note] = entry ?? [null, null, null];
  const notes = [];
  if (note) notes.push(note);
  if (token.liaisonNext && next) {
    const c = LIAISON[lang][token.key];
    notes.unshift(
      c
        ? `Liaison: carry [${c}] into “${next.core}”.`
        : `Liaison: link straight into “${next.core}”.`,
    );
  }
  return {
    ipa,
    syllables: syl ?? token.core,
    note: notes.join(' '),
    missing: !entry,
  };
}

function build(lang, lessons, tiers) {
  const built = lessons.map((lesson, index) => {
    const tokens = tokenize(lesson.text);
    const words = tokens.map((tok, i) => ({ ...tok, ...annotate(lang, tok, tokens[i + 1]) }));
    return {
      ...lesson,
      lang,
      index,
      code: `${lesson.tier}.${(index % 4) + 1}`,
      words,
    };
  });
  return { tiers, lessons: built };
}

export const CURRICULUM = {
  fr: build('fr', frLessons, frTiers),
  es: build('es', esLessons, esTiers),
};

export function findLesson(id) {
  const lang = id.slice(0, 2);
  return CURRICULUM[lang]?.lessons.find((l) => l.id === id) ?? null;
}
