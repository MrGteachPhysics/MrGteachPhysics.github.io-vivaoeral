# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + Tailwind CSS (specified by the user). No backend; progress lives in `localStorage`.

## Users

IGCSE / high-school students practising for French (`fr-FR`) and Spanish (`es-ES`) oral exams, alone, on a laptop at home or in a library, usually with a headset or built-in mic, in short sessions.

## Product Purpose

Rehearse oral-exam sentences out loud with real-time feedback on pronunciation and pacing, in the progression style of a typing trainer: short lessons, a word cursor that follows your voice, a scorecard, and 1–3 star mastery that unlocks the next lesson. Success: a student can say exam-grade sentences fluently at a steady target pace without hesitating.

## Positioning

A typing-trainer mechanic applied to speech: the cursor advances on recognised words, a pacemaker shows target pace across the passage, and every word carries its own IPA, syllables and liaison/stress notes.

## Operating Context

- Browser Web Speech APIs only (no API keys): `SpeechRecognition` for live matching, `speechSynthesis` for native reference audio.
- Mic access is often blocked (preview iframes, quiet study spaces); a Spacebar fallback advances the cursor at target pace.

## Capabilities and Constraints

- Two languages, 12 lessons each, in 3 tiers: Core Phonetics & Rhythm; Exam Connectors & Opinions; Spontaneous Narrative & Subjunctive.
- Per lesson: best stars (1–3), best WPM, best accuracy, persisted locally.
- Target pace adjustable 90–160 WPM; pauses over 1.5 s count as hesitations.
- **Silent (Spacebar) runs are scored on pace only**: pronunciation shows as "not measured" and the run is capped at 1 star.

## Evidence on Hand

- Curriculum: generic IGCSE level, not tied to one exam board. All sentences are authored for this app; there are no real student results, testimonials or institution endorsements, and none may be invented.

## Product Principles

1. Speaking is the score. Stars reflect real spoken runs; silent runs train pace only.
2. Never stall on the machine's mistakes: normalise accents and punctuation so natural speech flows.
3. Feedback within the same breath: word states change as you speak, not after.
4. Works without a mic. Every lesson can still be run from the keyboard.

## Accessibility & Inclusion

Full keyboard operation; respects `prefers-reduced-motion`; colour states are always paired with a non-colour cue (underline style, label or icon).
