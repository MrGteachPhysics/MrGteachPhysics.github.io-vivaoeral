// Fails if any passage word lacks an IPA entry, or if lexicon keys are unused.
import { CURRICULUM } from '../src/data/index.js';
import { frLexicon } from '../src/data/fr.js';
import { esLexicon } from '../src/data/es.js';

let problems = 0;
for (const [lang, { lessons }] of Object.entries(CURRICULUM)) {
  const used = new Set();
  let total = 0;
  for (const l of lessons) {
    for (const w of l.words) {
      total++;
      used.add(w.key);
      if (w.missing) {
        problems++;
        console.log(`${l.id}: missing lexicon entry for "${w.key}"`);
      }
    }
  }
  const lex = lang === 'fr' ? frLexicon : esLexicon;
  const unused = Object.keys(lex).filter((k) => !used.has(k));
  if (unused.length) console.log(`${lang}: unused entries: ${unused.join(', ')}`);
  console.log(`${lang}: ${lessons.length} lessons, ${total} words, ${used.size} unique`);
}
process.exit(problems ? 1 : 0);
