// Tokenizing, normalization and speech-to-passage alignment.

const APOSTROPHES = /[’‘ʼ`´]/g;

/** Lexicon key: lowercase, straight apostrophes, surrounding punctuation removed. */
export function lexKey(word) {
  return word
    .replace(APOSTROPHES, "'")
    .toLowerCase()
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
}

/** Matching key: accents, apostrophes, hyphens and punctuation stripped. */
export function norm(word) {
  return word
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(APOSTROPHES, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Split a passage into word tokens. "_" between two words marks a liaison.
 * Returns [{ i, display, core, key, norm, liaisonNext, sentence }]
 */
export function tokenize(text) {
  const tokens = [];
  let sentence = 0;
  for (const chunk of text.trim().split(/\s+/)) {
    const parts = chunk.split('_');
    parts.forEach((part, pi) => {
      const core = part.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '');
      tokens.push({
        i: tokens.length,
        display: part,
        core,
        key: lexKey(core),
        norm: norm(core),
        liaisonNext: pi < parts.length - 1,
        sentence,
      });
      if (/[.!?…]["»”]?$/.test(part)) sentence += 1;
    });
  }
  return tokens;
}

/** Plain text to speak (liaison markers removed). */
export function speakable(text) {
  return text.replace(/_/g, ' ');
}

// ---------------------------------------------------------------------------
// Fuzzy matching
// ---------------------------------------------------------------------------

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

// Recognisers spell by language model, so correct speech can come back as a
// homophone. Each group lists normalized spellings that sound alike.
const HOMOPHONES = {
  fr: [
    ['et', 'est', 'ai', 'es', 'e'],
    ['sont', 'son'],
    ['mes', 'mais', 'met', 'mets', 'mai'],
    ['ses', 'ces', 'cest', 'sest', 'sait', 'sais'],
    ['a', 'as', 'ah'],
    ['font', 'fond', 'fonds', 'fonts'],
    ['temps', 'tant', 'tend', 'tends', 'taon'],
    ['leurs', 'leur'],
    ['quand', 'quant', 'camp', 'qu', 'kan'],
    ['soit', 'soient', 'soi', 'sois'],
    ['fasse', 'face', 'fasses', 'facent'],
    ['vais', 'vrai'],
    ['ca', 'sa'],
    ['la', 'l'],
    ['mer', 'mere', 'maire'],
    ['lents', 'lent', 'lend'],
    ['fiers', 'fier', 'fiere', 'fieres'],
    ['vont', 'von'],
    ['faut', 'faux', 'fo'],
    ['trop', 'trot'],
    ['dans', 'dent', 'dents'],
    ['leau', 'lot', 'lo', 'l'],
    ['beau', 'bot', 'baux'],
    ['hier', 'yer'],
    ['dun', 'un'],
    ['y', 'i', 'il'],
    ['lyon', 'lion', 'lions'],
    ['julien', 'julie'],
    ['vienne', 'viennes', 'viennent'],
    ['voudrais', 'voudrait'],
    ['revisais', 'revisait'],
    ['etais', 'etait', 'jetais', 'jetait'],
    ['voulait', 'voulais'],
    ['faisait', 'faisais'],
    ['frere', 'freres'],
    ['petit', 'petits', 'petite', 'petites'],
    ['ami', 'amie', 'amis', 'amies'],
    ['plait', 'plais'],
    ['bac', 'back'],
    ['quil', 'qui', 'kil'],
    ['jai', 'j', 'ge'],
    ['de', 'deux', 'des'],
  ],
  es: [
    ['y', 'i', 'e'],
    ['a', 'ha', 'ah'],
    ['hay', 'ay', 'ahi'],
    ['vive', 'bibe'],
    ['voy', 'boy'],
    ['vamos', 'bamos'],
    ['porque', 'por'],
    ['lucia', 'lucilla'],
    ['valladolid', 'valladolit'],
    ['cayo', 'callo'],
    ['era', 'hera'],
    ['ella', 'eya'],
    ['ayer', 'aller'],
  ],
};

const NUMBERS = {
  fr: { un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5' },
  es: { un: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5' },
};

function buildHomophoneIndex(groups) {
  const index = new Map();
  for (const group of groups) {
    for (const w of group) {
      const set = index.get(w) ?? new Set();
      group.forEach((g) => set.add(g));
      index.set(w, set);
    }
  }
  return index;
}

const HOMOPHONE_INDEX = {
  fr: buildHomophoneIndex(HOMOPHONES.fr),
  es: buildHomophoneIndex(HOMOPHONES.es),
};

/** Strip French silent endings so "sont"/"son", "lents"/"lent" compare equal. */
function frLoose(w) {
  return w.replace(/(ent|es|s|x|t|d|e)$/, '');
}
/** Spanish spelling-level sound merges (b/v, ll/y, silent h, z/c). */
function esLoose(w) {
  return w
    .replace(/v/g, 'b')
    .replace(/ll/g, 'y')
    .replace(/h/g, '')
    .replace(/z/g, 's')
    .replace(/c([ei])/g, 's$1');
}

/**
 * Score how well a heard token matches a target word (both normalized).
 * Returns 0 (no match) to 1 (exact).
 */
export function matchScore(target, heard, lang) {
  if (!target || !heard) return 0;
  if (target === heard) return 1;
  const homos = HOMOPHONE_INDEX[lang]?.get(target);
  if (homos?.has(heard)) return 0.95;
  if (NUMBERS[lang]?.[target] === heard) return 0.95;

  const loose = lang === 'fr' ? frLoose : esLoose;
  const lt = loose(target);
  const lh = loose(heard);
  if (lt.length >= 2 && lt === lh) return 0.9;

  // Short words must match exactly (or via the tables above).
  if (target.length <= 3) return 0;
  const dist = levenshtein(target, heard);
  const ratio = 1 - dist / Math.max(target.length, heard.length);
  return ratio >= 0.72 ? ratio : 0;
}

/**
 * Try to match target word t against heard tokens starting at index i.
 * Allows the recogniser to split one word into two or three tokens
 * ("peut être" for "peut-être", "l après midi" for "l'après-midi").
 * Returns the number of heard tokens consumed, or 0.
 */
function matchAt(targets, t, heard, i, lang) {
  const target = targets[t];
  if (matchScore(target, heard[i], lang)) return 1;
  if (i + 1 < heard.length) {
    const two = heard[i] + heard[i + 1];
    if (matchScore(target, two, lang) >= 0.85) return 2;
    if (i + 2 < heard.length && matchScore(target, two + heard[i + 2], lang) >= 0.85) return 3;
  }
  return 0;
}

const LOOKAHEAD = 4;

/** Loose similarity for a word the recogniser got wrong but whose neighbours line up. */
function closeEnough(target, heard, lang) {
  if (!target || !heard) return false;
  if (matchScore(target, heard, lang)) return true;
  // Short function words (le/la/les, de/des, el/la, en/un…) are spelled by the
  // recogniser's language model, not by what was said: trust the context.
  if (target.length <= 4) return true;
  const dist = levenshtein(target, heard);
  return 1 - dist / Math.max(target.length, heard.length) >= 0.66;
}

/**
 * Align a heard transcript against target words, starting at target index `from`.
 * Greedy, forward-only. Extra heard tokens (fillers, repeats) are ignored.
 *
 * - exact / fuzzy / homophone / split-word matches are hits;
 * - a mis-transcribed word counts as a hit ("sub") when the next heard token
 *   matches the next target word, so context confirms it was said;
 * - a word is only skipped when a later target is matched confidently
 *   (long word, or confirmed by the following heard token).
 *
 * Returns ordered events: { t, kind: 'hit' | 'skip', heard?: string }.
 * `heard` on a skip is what the recogniser wrote while that word was expected.
 */
export function align(targets, from, heardTokens, lang) {
  const heard = heardTokens.filter(Boolean);
  const events = [];
  let stray = [];
  let t = from;
  let i = 0;
  while (i < heard.length && t < targets.length) {
    const used = matchAt(targets, t, heard, i, lang);
    if (used) {
      events.push({ t, kind: 'hit' });
      t += 1;
      i += used;
      stray = [];
      continue;
    }

    // Substitution confirmed by context: heard[i] stands in for targets[t].
    if (
      t + 1 < targets.length &&
      i + 1 < heard.length &&
      matchAt(targets, t + 1, heard, i + 1, lang) &&
      closeEnough(targets[t], heard[i], lang)
    ) {
      events.push({ t, kind: 'hit', sub: heard[i] });
      t += 1;
      i += 1;
      stray = [];
      continue;
    }

    let jumped = false;
    for (let k = 1; k <= LOOKAHEAD && t + k < targets.length; k++) {
      const usedK = matchAt(targets, t + k, heard, i, lang);
      if (!usedK) continue;
      const long = targets[t + k].length >= 4;
      const confirmed =
        t + k + 1 < targets.length &&
        i + usedK < heard.length &&
        matchAt(targets, t + k + 1, heard, i + usedK, lang) > 0;
      if (!long && !confirmed) continue;
      for (let s = t; s < t + k; s++) {
        events.push({ t: s, kind: 'skip', heard: s === t ? stray.join(' ') : '' });
      }
      events.push({ t: t + k, kind: 'hit' });
      t = t + k + 1;
      i += usedK;
      stray = [];
      jumped = true;
      break;
    }
    if (!jumped) {
      stray.push(heard[i]);
      if (stray.length > 4) stray.shift();
      i += 1;
    }
  }
  return events;
}

/** True when any heard alternative plausibly spells the target word. */
export function heardAnywhere(target, tokens, lang) {
  if (target.length < 4) return false;
  for (const tok of tokens) if (matchScore(target, tok, lang) >= 0.8) return true;
  return false;
}

/** Split a raw recogniser transcript into normalized tokens. */
export function heardTokens(transcript) {
  return transcript
    .replace(APOSTROPHES, "'")
    .split(/[\s]+/)
    .map(norm)
    .filter(Boolean);
}
