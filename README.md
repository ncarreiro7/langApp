# Introduction to Languages

A grammar-first language trainer for living in Belgium: **Belgian French** and **Flemish Dutch**, for a learner whose own language is Portuguese (or English). The goal is reading, writing and speaking with confidence at A1–A2, ready to start B1.

## What's inside

- **90 lessons** (French and Dutch), grouped by level and unit: first steps (greetings, formal and informal "you", the alphabet and spelling), irregular verbs (one verb per lesson), regular verbs, building blocks (numbers, time, articles, plurals, possessives, this/that, adjectives, prepositions of place), everyday topics (the home, describing people, likes, weather, directions, food, needs) and grammar (questions, negation, past, future, conditionals, pronouns, Dutch word order and separable verbs).
- **Guided lesson flow**: 1 Introduction (what it is, when and how to use it, exceptions; a comparison with Portuguese in Portuguese mode) → 2 Rules (tables: Subject | Verb, with translations) → 3 Vocabulary (word cards, opposites in pairs, example sentences with audio) → 4 Examples → 5 Practice → final reading test.
- **Randomised exercises** generated from each lesson: conjugation drills for every subject, gap-fills, correct-or-not sentences, matching, meaning ↔ word, opposites, build the sentence, write, listen and write, speak.
- **Spaced review**: a mastered lesson comes back after 1, 3, 7, 16 and 35 days.
- **Quick reference** (all rules and tables, searchable) and a **vocabulary library** (every word, searchable, with audio).
- Translations in **European Portuguese** or English, switchable in Settings.

## Project structure

```
index.html            page, styles and settings sheet
app.js                the app: screens, exercises, review scheduling, audio, speech
whisper.js            on-device speech-to-text for Brave, Opera, Firefox (Whisper via transformers.js)
coi.js                service worker that lets whisper.js use several CPU cores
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
  content-firststeps.js greetings, tu/vous and jij/u, the alphabet (both languages)
  content-describe.js adjectives, describing people, saying what you like (both languages)
  content-home.js     il y a / er is and the home, prepositions of place, weather (both languages)
  content-verbs-fr.js French ‑ir and ‑re verbs, partir/sortir/dormir, voir, lire, écrire
                      (these four add their own OPP / WEX entries with Object.assign, so they load last)
  content-path.js     the learning path: lesson order and stage headings per language
```

Load order matters: `content-fr.js` first, `app.js` last (see `index.html`).

## Adding a lesson

Push an object onto `LESSONS.fr` or `LESSONS.nl` in any content file (or a new one added to `index.html`), then add its id to the right stage in `content/content-path.js`, after the lessons it relies on (the check fails if a lesson is missing from the path):

```js
{ id, u /* unit */, lv /* "A2", optional */, t /* title */, m:[en,pt], s:[en,pt],
  g:{ what:[en,pt],                                   // intro
      when:[[en,pt,[[sentence,en,pt], ...]]], how:[...], watch:[...],   // item = explanation + examples
      cmp:[[pt,[[sentence,en,pt]]]] },                // pt-only comparison with Portuguese
                                                      // an example [sentence,false] is a wrong form (struck through)
  i:[[en,pt], ...],                 // rule paragraphs (*bold* allowed)
  cs:[V(verb,en,pt,[[form,en,pt] /* one per SUBJ row */])],   // verb tables, optional
  tb:{h:[[en,pt]], r:[[cell]]} or [tables],                   // other tables, optional
  v:[[word,en,pt]], x:[[sentence,en,pt]], b:[[sentence,en,pt],[...]],
  f:[[ "sentence with ___", [right, wrong, wrong], en, pt ]],
  tf:[[sentence, isCorrect, whyEn, whyPt]],
  r:{t, en, pt, q:[[question, en, pt, [accepted keywords]]]} }
```

Exercise pools (conjugation drills, gap-fills, correct-or-not items) are generated automatically from this data.

Then check the content and record its audio:

```
node tools/check.mjs      # format, counts, no Portuguese in English text, no Brazilian forms
node tools/audio.mjs      # records the new sentences
```

## Running it

It's a static site with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To publish with **GitHub Pages**: Settings → Pages → Deploy from branch → `main` / root.

## Audio

Every word and sentence in the lessons has a pre-recorded clip in `audio/<lang>/<id>.mp3`, spoken by one female Belgian voice per language (French: Charline, `fr-BE`; Dutch: Dena, `nl-BE`). `audio/index.js` lists the clips that exist. Text without a clip (for example Claude's "more examples") falls back to the browser's French/Dutch voice.

After changing lesson content, record the new text:

```
pip install edge-tts      # once
node tools/audio.mjs      # records only what is missing, removes clips no longer used
```

The **Lesson audio** GitHub Action does the same on every push that changes `content/`, and commits the clips.

## Speaking

The "Speak" button uses the browser's own speech recognition (`fr-BE` / `nl-BE`) in Chrome, Edge and Safari. Opera, Brave and Firefox have none that works, so there `whisper.js` runs OpenAI's Whisper inside the page instead (transformers.js from jsDelivr, model from Hugging Face): `whisper-small` (about 250 MB) on computers, `whisper-base` (about 75 MB) on phones. It downloads once, is cached by the browser, works offline afterwards, and the audio never leaves the device. The recording stops by itself after a short pause. To use several CPU cores the page must be cross-origin isolated; GitHub Pages can't send those headers, so `coi.js` (a service worker registered only in those browsers) adds them, and the first visit reloads once. When there is no microphone access at all, the app suggests the microphone on the phone keyboard. The check turns digits into words ("70" → *septante* / *zeventig*) because recognisers write numbers as digits.

## Features that need Claude

When the page runs as a Claude artifact, it can also use:

- the Claude voice and Claude's speech-to-text,
- conversation practice with Claude,
- "more examples" from Claude.

Outside Claude these switch off on their own, and everything else works the same.

Progress is saved in the browser (`localStorage`), per device.
