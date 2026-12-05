# Viva: oral exam trainer

Practise French (`fr-FR`) and Spanish (`es-ES`) IGCSE oral-exam passages out loud. The cursor follows your voice word by word, and a pacer bar moves ahead at your target pace. Each word can show its IPA, syllables and liaison or stress notes. It works like a typing trainer, but for speech.

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL in **Chrome or Edge**. Safari also works. Firefox has no speech recognition, so it starts in Spacebar mode.

## How a run works

| Input | What advances the cursor | Scoring |
| --- | --- | --- |
| **Mic** | Each recognised word (live, from interim results). `Space` skips a word you're stuck on, and that word counts as missed. | Pronunciation %, pace and hesitations. Up to 3 stars. |
| **Spacebar** | Tap `Space` once per word, or hold it to glide at the target pace. | Pace and hesitations only. Pronunciation is "not measured" and the run is capped at 1 star. |

- **Two cursors.** The ink cursor under the text snaps to your current word in 140 ms. The pacer bar above the text glides at the target WPM (90–160). Both turn amber when you drift more than 1.5 words from target pace.
- **Hesitations.** Any pause longer than 1.5 s counts as one, live. The word after it is marked amber with a dashed underline.
- **Word marks.** Clean words get a solid emerald underline, hesitations a dashed amber one, and missed words a dotted rose one. The underline style carries the meaning without colour.
- **Listen first.** Plays a native `speechSynthesis` voice for the locale at 0.75× or 1.0×. Click any word to hear it on its own.
- **Progress.** Best stars, WPM and accuracy are saved in `localStorage` (`viva.progress.v1`). One star unlocks the next lesson.

Keys: `Enter` starts a run, `Esc` stops it without saving, `L` plays Listen first, `Space` advances or skips.

## Project layout

```
src/
  hooks/useSpeechPacer.js     recognition lifecycle, Spacebar fallback, stall detection, live metrics
  hooks/useSpeechSynthesis.js native voice loading and ranking, sentence-chunked playback with word boundaries
  lib/text.js                 tokenizing, accent/punctuation normalization, homophone-tolerant fuzzy matching, alignment
  lib/progress.js             star rules, localStorage persistence, unlock rules
  data/fr.js, data/es.js      12 lessons each + per-word lexicon [IPA, syllables, note]
  components/                 TopBar, LessonMap, Stage, Teleprompter, PaceTrack, Scorecard, …
scripts/check-lexicon.mjs     fails if any passage word lacks phonetics
```

Passage markup: `nous_avons` joins two words with a mandatory liaison, which is drawn as an arc. In the syllable strings, `ˈ` marks the stressed syllable, which is shown in bold.

## Speech engine notes

- Recognition runs `continuous` with `interimResults`. Each result event re-aligns the whole transcript of the current session against the passage. The cursor only moves forward.
- Matching ignores accents, apostrophes, hyphens and punctuation. It accepts homophones the recogniser tends to spell differently (`sont`/`son`, `mes`/`mais`, `vive`/`bibe`) and words split across tokens (`l'après midi`). A word is only marked missed when later speech confidently matches a word after it.
- Chrome ends continuous sessions after silence. The engine restarts them from the current word and gives up with a message if they keep failing.
- Permission denied, no microphone or an unsupported language switches the lesson to Spacebar mode with an inline notice. The run is never stuck.
- Chrome's recognition goes through Google's servers, so it needs an internet connection.
