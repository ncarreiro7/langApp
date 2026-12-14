# Samen – Ensemble

A grammar-first language trainer for living in Belgium: **Belgian French** and **Flemish Dutch**, for a learner whose own language is Portuguese (or English). The goal is reading, writing and speaking with confidence at A1–A2, ready to start B1.

## What's inside

- **64+ lessons** (French and Dutch), grouped by level and unit: irregular verbs (one verb per lesson), regular verbs, building blocks (numbers, time, articles, plurals, possessives, this/that), everyday topics (directions, food, needs) and grammar (questions, negation, past, future, conditionals, pronouns, Dutch word order and separable verbs).
- **Guided lesson flow**: 1 Introduction (with a comparison to Portuguese) → 2 Rules (tables: Subject | Verb, with translations) → 3 Vocabulary (word cards, opposites in pairs, example sentences with audio) → 4 Examples → 5 Practice → final reading test.
- **Randomised exercises** generated from each lesson: conjugation drills for every subject, gap-fills, correct-or-not sentences, matching, meaning ↔ word, opposites, build the sentence, write, listen and write, speak.
- **Spaced review**: a mastered lesson comes back after 1, 3, 7, 16 and 35 days.
- **Quick reference** (all rules and tables, searchable) and a **vocabulary library** (every word, searchable, with audio).
- Translations in **European Portuguese** or English, switchable in Settings.

## Project structure

```
index.html            page, styles and settings sheet
app.js                the app: screens, exercises, review scheduling, audio, speech
content/
  content-fr.js       core French lessons (also defines LESSONS, V() and SUBJ)
  content-nl.js       core Dutch lessons
  content-topics.js   everyday topics (both languages)
  content-a1.js       numbers, time & dates, articles & gender, possessives, reflexive verbs
  content-deixis.js   this / that, here / there
  content-articles.js definite vs indefinite articles
  content-plural.js   singular and plural
  content-a2-fr.js    French A2
  content-a2-nl.js    Dutch A2
  content-opposites.js opposites, keyed by vocabulary entry
  content-examples.js extra example sentences per word
```

Load order matters: `content-fr.js` first, `app.js` last (see `index.html`).

## Adding a lesson

Push an object onto `LESSONS.fr` or `LESSONS.nl` in any content file (or a new one added to `index.html`):

```js
{ id, u /* unit */, lv /* "A2", optional */, t /* title */, m:[en,pt], s:[en,pt],
  i:[[en,pt], ...],                 // rule paragraphs (*bold* allowed)
  cs:[V(verb,en,pt,[[form,en,pt] /* one per SUBJ row */])],   // verb tables, optional
  tb:{h:[[en,pt]], r:[[cell]]} or [tables],                   // other tables, optional
  v:[[word,en,pt]], x:[[sentence,en,pt]], b:[[sentence,en,pt],[...]],
  f:[[ "sentence with ___", [right, wrong, wrong], en, pt ]],
  tf:[[sentence, isCorrect, whyEn, whyPt]],
  r:{t, en, pt, q:[[question, en, pt, [accepted keywords]]]} }
```

Exercise pools (conjugation drills, gap-fills, correct-or-not items) are generated automatically from this data.

## Running it

It's a static site with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To publish with **GitHub Pages**: Settings → Pages → Deploy from branch → `main` / root.

## Features that need Claude

When the page runs as a Claude artifact, it can use:

- the Claude voice,
- speech-to-text in French or Dutch,
- conversation practice with Claude,
- "more examples" from Claude.

Outside Claude (for example on GitHub Pages) these switch off on their own. The app then uses the device's own French/Dutch voice and the phone keyboard's microphone instead, and everything else works the same.

Progress is saved in the browser (`localStorage`), per device.
