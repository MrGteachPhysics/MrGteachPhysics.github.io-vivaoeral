---
name: Viva
description: An oral-exam trainer where the passage is the interface, read like a teleprompter on warm paper.
colors:
  paper: "#f8f7f4"
  sheet: "#fdfcfa"
  shelf: "#f0eee9"
  ink: "#18181b"
  ink-2: "#3f3f46"
  ink-3: "#5c5c66"
  ink-4: "#8a8a93"
  hairline: "#e4e4e7"
  rule: "#d4d4d8"
  clean: "#10b981"
  clean-ink: "#047857"
  clean-wash: "#e7f6ef"
  drift: "#f59e0b"
  drift-ink: "#a35207"
  drift-wash: "#fdf3e1"
  miss: "#ef4444"
  miss-ink: "#b91c1c"
  miss-wash: "#fcebea"
typography:
  display:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  passage:
    fontFamily: "Newsreader Variable, Lora, Georgia, serif"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 2.5
    fontVariation: "'opsz' auto"
  lens-word:
    fontFamily: "Newsreader Variable, Lora, Georgia, serif"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1.1
  target-preview:
    fontFamily: "Newsreader Variable, Lora, Georgia, serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  readout:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SFMono-Regular, monospace"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1, 'zero' 0"
  mono-small:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SFMono-Regular, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum' 1, 'zero' 0"
rounded:
  word: "3px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "999px"
spacing:
  hairline-gap: "1px"
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "32px"
  xl: "48px"
  container: "1240px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ink-2}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "40px"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.shelf}"
  button-quiet:
    textColor: "{colors.ink-3}"
    rounded: "{rounded.lg}"
    height: "36px"
  button-quiet-hover:
    textColor: "{colors.ink}"
  segmented:
    backgroundColor: "{colors.shelf}"
    textColor: "{colors.ink-3}"
    rounded: "{rounded.lg}"
    padding: "2px"
  segmented-thumb:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  lesson-tile:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "20px"
  lesson-tile-hover:
    backgroundColor: "{colors.sheet}"
  lesson-tile-next:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
  readout:
    textColor: "{colors.ink}"
    typography: "{typography.readout}"
    padding: "16px"
  chip-missed:
    backgroundColor: "{colors.miss-wash}"
    textColor: "{colors.miss-ink}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  chip-hesitant:
    backgroundColor: "{colors.drift-wash}"
    textColor: "{colors.drift-ink}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  badge-best:
    backgroundColor: "{colors.clean-wash}"
    textColor: "{colors.clean-ink}"
    rounded: "4px"
    padding: "2px 6px"
  tooltip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
  kbd:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-2}"
    typography: "{typography.mono-small}"
    rounded: "4px"
    padding: "0 4px"
---

# Design System: Viva

## Overview

**Creative North Star: "The Typing Trainer for the Voice"**

Viva is a sheet of warm paper with a passage set on it in a reading serif, and two thin marks moving through that passage as you speak. Everything else (controls, readouts, the lesson map) is set back in a quiet geometric sans and charcoal greys so the target-language text carries the screen. The density is that of a practice instrument: hairline-ruled grids, small labels, tabular numbers, no decoration that does not report something.

Colour is not brand here; it is feedback. The neutral world is paper, ink and hairline, and the three semantic hues appear only when a word has a state or the pace has drifted. Each hue is always paired with a non-colour cue (an underline style, a label, a dot legend), so the system reads in greyscale.

Motion is small and causal. The ink cursor snaps under the word you are on; a graphite pacer glides above the line at the target pace; when you are on pace the two lock together in ink. Presses scale to 0.97, panels arrive with a 6px rise, and every movement collapses to fades or nothing under reduced motion.

**Key Characteristics:**
- Warm paper canvas, charcoal ink, hairline rules; flat surfaces.
- Colour reserved for word state and pace drift, each hue paired with an underline style.
- Three type voices with fixed jobs: sans for UI, serif for target-language text, mono for numbers, IPA and keycaps.
- The two-cursor signature: ink cursor snaps, pacer glides, they merge on pace.
- One press (scale 0.97, 160ms) for everything pressable.

## Colors

A warm-neutral paper and charcoal world with three semantic hues held in reserve, each in a mark, ink and wash strength.

### Primary
- **Charcoal Ink** (ink): the one strong voice. Body text, primary buttons, the ink cursor, the pace progress line, filled stars, the focus ring, the outline on the next lesson tile, and the merged pacer. Hover on ink buttons steps to **Graphite** (ink-2).

### Semantic (state only)
- **Emerald Clean** (clean / clean-ink / clean-wash): a word recognised cleanly (solid underline in the mark hue, word text in the deepened ink), the on-pace label, and the "Best" badge on a personal record.
- **Amber Drift** (drift / drift-ink / drift-wash): a hesitation before a word (dashed underline), the pacer and pace tick when you drift more than 1.5 words, the stalled ink cursor, off-target pace and hesitation readouts, hesitated words in the retry list.
- **Rose Miss** (miss / miss-ink / miss-wash): a missed word (dotted underline), low pronunciation readouts, missed words in the retry list.

The mark strength (`clean`, `drift`, `miss`) is for lines, dots and bars only. Text in a state colour always uses the deepened `-ink` variant; chips and badges sit on the `-wash` variant with a 30-35% mark-colour border.

### Neutral
- **Paper** (paper): the page and resting lesson tiles; also the text colour on ink buttons.
- **Sheet** (sheet): a lifted surface one step lighter than paper: secondary buttons, the segmented thumb, tooltips, keycaps, hovered and next tiles.
- **Shelf** (shelf): a recessed surface one step darker: the segmented track, notices, outline-button hover, and the highlight behind a hovered word or the word being spoken aloud.
- **Graphite ramp** (ink-2, ink-3, ink-4): secondary text, labels and hints, units and disabled meta. ink-4 is also the resting pacer.
- **Hairline** (hairline): every border and grid rule.
- **Rule** (rule): the stronger line: border on hovered secondary buttons, empty star outlines, slider track, separators like "/" and "·".

### Named Rules
**The State-Only Colour Rule.** Emerald, amber and rose appear only to report a word's state, pace drift, or a personal-best outcome. Nothing is coloured for brand, emphasis or decoration.

**The Paired Cue Rule.** Every state hue travels with a non-colour cue: clean is a solid underline, hesitation a dashed underline (7px dash, 4px gap), missed a dotted underline (3px dot, 3px gap); legend dots and chips carry text or a screen-reader label.

**The Three Strengths Rule.** Each semantic hue has a mark, an ink and a wash. Marks never set text; washes never stand alone without the ink text on them.

## Typography

**UI Font:** Plus Jakarta Sans Variable (ui-sans-serif, system-ui)
**Target-language Font:** Newsreader Variable, optical sizing on (Lora, Georgia)
**Numbers Font:** JetBrains Mono Variable, tabular figures, plain zero (ui-monospace)

**Character:** A tight, slightly rounded geometric sans runs the instrument; a bookish optical-size serif carries every French and Spanish word so the passage reads as text, not UI; a mono sets anything measured.

### Hierarchy
- **Display** (700, 34px, 30px under 640px, 1.1, -0.025em): the Lesson Map title only.
- **Headline** (700, 28px / 26px mobile, -0.025em): the Stage lesson title; the scorecard verdict steps down to 20px / -0.02em.
- **Title** (600, 16-18px, -0.01 to -0.015em): lesson tile titles and tier headings. The tier number sits inline in ink-4 at 500 weight, part of the heading, not above it.
- **Body** (400, 14-15px, 1.625): lesson intros, tier blurbs, tips (max 55ch), word notes. Usually ink-2 or ink-3.
- **Label** (500, 12-13px): control labels, readout labels, status lines, legend text.
- **Passage** (Newsreader 400, 24 / 30 / 34px at base / sm / lg, line-height 2.6 to 2.5): the teleprompter text. The tall leading is load-bearing: it holds the pacer above and the ink cursor plus lens tag below each line.
- **Lens word** (Newsreader 34px, 1.1): the "Now saying" word in the rail. Tile previews use Newsreader 16px / 1.45; lesson focus lines and the Stage subtitle are Newsreader italic 15-17px in ink-3.
- **Readout** (JetBrains Mono 26px, 1, -0.02em): live pace, pronunciation, hesitations, time. Scorecard values are 17px mono; IPA is 13-15px mono in ink-2, always bracketed.

### Named Rules
**The Three Voices Rule.** Sans for interface, serif for anything in the target language (passage, previews, lens word, retry chips, tooltip headword), mono for numbers, IPA, lesson codes and keycaps. A target-language word is never set in the sans.

**The Stressed Syllable Rule.** Syllable breakdowns separate parts with a middle dot in ink-4 and set the stressed syllable bold in ink; no colour marks stress.

## Layout

A centred column capped at 1240px with 20px gutters (32px from 640px). The top bar is a 64px sticky strip on paper with a hairline bottom rule.

The Lesson Map is a heading row (title and intro left, the single "Continue" action right from 768px), then three tiers 48px apart. Each tier is a hairline-ruled grid: tiles share 1px gaps over a hairline background inside a 12px-radius frame, one column, two from 640px, four from 1024px. Tiles are at least 208px tall with 20px padding.

The Stage is a control strip ruled top and bottom by hairlines, then a 12-column grid from 1024px: the passage takes 8 columns, the feedback rail takes 4 behind a hairline left rule with 40px inset. Below 1024px the rail stacks under the passage. The pace track sits above the passage, labelled "Pace" left and a fixed-width live label right.

Spacing steps cluster at 8, 12, 20, 32 and 48px; readout cells and list rows use 12-16px internal padding.

## Elevation & Depth

Flat by default. Depth is tonal: shelf sits below paper, sheet sits above it, hairlines separate everything. Shadows are functional and appear on three things only: the segmented thumb (a 1px contact shadow plus a 1px ink ring at 6%), the floating word tooltip (a soft 20px drop at 25% ink), and the next lesson tile, which uses a 1.5px inset ink ring as an outline rather than a shadow.

### Shadow Vocabulary
- **Thumb contact** (`0 1px 2px rgba(24,24,27,0.08), 0 0 0 1px rgba(24,24,27,0.06)`): the raised thumb of a segmented control.
- **Floating tooltip** (`0 6px 20px -8px rgba(24,24,27,0.25), 0 1px 2px rgba(24,24,27,0.06)`): word tooltips, the only element that floats over content.
- **Next-tile ring** (`inset 0 0 0 1.5px #18181b`): marks the one lesson to do next.

### Named Rules
**The Flat Paper Rule.** Surfaces separate by tone and hairline. A shadow appears only on something that physically sits above another layer (a thumb, a floating tooltip); never as decoration. No gradients except the underline marks and the slider fill, which are drawn with gradients for technical reasons.

## Shapes

Gently rounded, never pill-shaped for containers. Buttons, inputs, segmented tracks and the tooltip use 8px; inner elements (segmented options, chips, the next-lesson "Start" tag) use 6px; frames that hold grids (lesson tiers, readout block) use 12px with tiles clipped square inside. Words carry a 3px radius for their hover highlight. Fully round shapes are reserved for small marks: the slider thumb, legend and live dots, and the 2-3px cursor and pacer bars with round caps. Lines are thin: 1px hairlines, a 2px pacer and track, a 3px ink cursor and state underline.

## Components

### Buttons
Confident ink slabs and quiet sheet buttons, all sharing one press.
- **Shape:** 8px radius; heights 44px (map Continue, Next lesson), 40px (Start, Stop, Run again, Drill), 36px (Listen, icon buttons, quiet links).
- **Primary:** ink fill, paper text, 600 weight at 13-14px, trailing arrow icon where it moves you on. Hover steps to graphite.
- **Secondary:** sheet fill, ink text, hairline border; hover deepens the border to rule.
- **Outline (Stop):** ink border on paper; hover fills shelf.
- **Quiet:** no fill, ink-3 text, hover to ink (back link, Lesson map).
- **Press:** every pressable scales to 0.97 on a 160ms ease-out, with 120ms colour transitions. Disabled drops to 40-45% opacity with a not-allowed cursor. Focus is a 2px ink outline at 2px offset.

### Segmented control
- **Style:** shelf track, hairline border, 2px inset; options in ink-3, the selected option in ink over a sheet thumb that slides between options (180ms ease-out). Used for the language switch (13px, 32px tall) and the input choice. Disabled state fades the whole control to 50%.

### Lesson tile
- **Style:** paper cell in a hairline grid; header row of mono lesson code and stars (or a lock icon), sans title, serif italic focus line, serif passage preview, then a mono "wpm / %" footer or a status line.
- **States:** hover lifts to sheet; the next lesson is sheet with the 1.5px ink inset ring and an ink "Start" tag; locked tiles drop text to ink-2/ink-3 and say what unlocks them.

### Stars
Outline stars in rule, filled stars in ink; never gold. On the scorecard earned stars pop in (scale 0.86 to 1, 200ms) staggered 0 / 70 / 150ms.

### Readouts
A 2x2 hairline-ruled block in a 12px frame: 12px label in ink-3, 26px mono value, mono unit in ink-4. Values turn drift-ink when pace is more than 25% off target or hesitations occur; empty values are an em dash in ink-4.

### Retry chips and badges
Serif word plus a speaker icon on the state wash with a mark-coloured border, text in the state ink; a dot legend below names "missed" and "hesitated". The "Best" badge is clean-wash with clean-ink 11px semibold text.

### Teleprompter (signature)
The passage is the interface.
- **Word states:** pending words in ink; upcoming words at 78% ink; clean, hesitant and missed words take their state ink and draw their underline in from the left (160ms ease-out). Hovered and spoken-aloud words sit on shelf.
- **Ink cursor:** a 3px ink bar under the current word, sized to its width, moving on a 140ms ease-out; it jumps without animation when it changes line. It turns amber while you stall. The lens tag (IPA in mono, syllables) rides beneath it on the same timing.
- **Pacer:** a 2px graphite (ink-4) bar riding above the line, advanced every frame at the target pace (linear, never eased). It turns amber when you drift more than 1.5 words and turns ink and locks onto your word when you are on pace, so the two cursors bracket one word.
- **Pace track:** a 2px hairline track with an ink progress line (140ms ease-out) and a 2px x 16px pacer tick that follows the same graphite / amber / ink logic.
- **Liaison arcs:** a small hand-drawn arc in ink-3 between linked words, reused in focus lines.

### Word tooltip
Sheet card, hairline border, 8px radius, floating shadow; serif headword at 20px, bracketed mono IPA, syllables, an optional note. Opens after 260ms, instantly when moving between words, scaling from 0.97 with a 2px rise over 125ms.

### Notices
Shelf panel with hairline border, 8px radius, a leading icon in ink-2, 14px ink text, dismiss control; arrives with the 220ms rise.

### Inputs
The target-pace slider: 2px track filled ink to the value over rule, a 14px sheet thumb with a 2px ink ring that scales 1.15 while dragged. The mic select is a 36px sheet field with a hairline border.

## Do's and Don'ts

### Do:
- **Do** keep colour for word state, pace drift and personal-best outcomes only, and pair it with its underline style (solid clean, dashed hesitation, dotted miss) or a text label.
- **Do** set state-coloured text in the `-ink` variant and reserve the pure hue for lines, dots and bars.
- **Do** set every target-language word in Newsreader, every measured number, IPA string, lesson code and keycap in JetBrains Mono with tabular figures, and everything else in Plus Jakarta Sans.
- **Do** separate surfaces with hairlines (#e4e4e7) and the paper / sheet / shelf tones; use 1px-gap hairline grids for collections.
- **Do** give every pressable the shared press: scale 0.97 over 160ms on cubic-bezier(0.23, 1, 0.32, 1).
- **Do** move the ink cursor on a 140ms ease-out and the pacer linearly with the clock; merge them in ink when on pace and turn the pacer amber on drift.
- **Do** replace transforms with fades or nothing under prefers-reduced-motion.

### Don't:
- **Don't** colour anything for brand or emphasis: no coloured buttons, links, headings or gold stars.
- **Don't** convey a word state by colour alone.
- **Don't** add decorative shadows or gradients; shadows are for the segmented thumb and floating tooltip only.
- **Don't** set target-language text in the sans or the mono, or set prose in the mono.
- **Don't** ease the pacer; it is a clock and moves linearly.
- **Don't** put labels above headings as kickers or eyebrows; tier numbers sit inline in the heading.
