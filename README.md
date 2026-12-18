# Introduction to Languages

A language course for living in Belgium: **Belgian French** and **Flemish Dutch**, for a learner whose own language is Portuguese (or English). The goal is reading, listening, writing and speaking with confidence at A1–A2: managing alone at the town hall, the doctor, work and the shops, ready to start B1.

## What's inside

- **Over 90 lessons per language**, in a learning path of 11–12 stages. Short word lessons come just before the grammar lessons that use their words (about 1,000 words per language). The last three stages are real errands: at the counter and on the phone; home, work and health; out and about. Topics: first steps (greetings, formal and informal "you", the alphabet and spelling), irregular verbs (one verb per lesson), regular verbs, building blocks (numbers, time, articles, plurals, possessives, this/that, adjectives, prepositions of place), everyday topics (the home, describing people, likes, weather, directions, food, needs) and grammar (questions, negation, past, future, conditionals, pronouns, Dutch word order and separable verbs).
- **Guided lesson flow**: 1 Vocabulary (word cards, opposites in pairs, example sentences with audio) → 2 Lesson (three sentences to hear first, then the rule, how it is used, tables and traps; less important parts are folded) → 3 Practice (about 15 exercises, then one true sentence of your own) → final test: listen to a text, read it, answer.
- **Randomised exercises** generated from each lesson: conjugation drills for every subject, gap-fills, correct-or-not sentences, matching, meaning ↔ word, opposites, build the sentence, write, listen and write, numbers by ear, speak.
- **Sentence drills** (about 240 per language): change a sentence — negative, question, past, future, plural, polite, another word order. Practice mixes them with earlier material.
- **Fair marking**: another right word order, *tu* or *vous*, *nous* or *on*, *je* or *jij* are accepted when the translation allows them; grammar mistakes are not. When the app can't tell, "My answer means the same" takes the exercise out of the score.
- **From recognising to recalling**: choose → type from memory → use in a sentence. A missed exercise comes back a few steps later. A lesson is mastered with the reading test passed and at least 60 % of the exercises right the first time.
- **Quick answers**: about 60 questions people in Belgium really ask, heard without text and answered at once, with your own details. They also close every review.
- **Sound training** for the sounds that cause misunderstandings (4 per language): tips, then "which one do you hear?".
- **Checkpoints** at the end of each stage and a final check for A1 and for A2: what you can now do, then a mixed test without choices, quick answers and a short message to write.
- **Stories** at the end of each stage (32 French, 30 Dutch): listen first with the text hidden (the text and its translation can be opened at any time), answer, then read along. Each person in a story has their own voice. They use only words already taught.
- **Role-plays** (20 per language: café, registering at the town hall, police, landlord, job interview…): the app speaks, the learner answers aloud or types, then does it again faster and by ear only. They work in any browser.
- **Spaced review** for every word, verb and grammar topic: each comes back after 1, 3, 7, 16, 35 and 90 days, sooner when missed.
- **Quick reference** (all rules and tables, searchable) and a **vocabulary library** (every word, searchable, with audio).
- Translations in **European Portuguese** or English, switchable in Settings.

## Project structure

```
index.html            page, styles and settings sheet
app/
  core.js             state, storage, lesson catalog, corpus, spaced-repetition memory
  audio.js            pre-recorded clips, TTS voices, sound effects, speech-to-text, Claude bridges
  judge.js            fair sentence grading, reading-test matching, role-play & word checks
  exercises.js        exercise pool generator, step runner, feedback, results, all exercise types
  extras.js           stories, role-plays, Belgian forms, quick answers, sounds, checkpoints
  views.js            home, lesson notes, quick reference, vocabulary library, settings, boot
speech.js             who says each line of a reading text or story, and in which voice (also used by tools/audio.mjs)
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
  content-stage1.js   the very first lessons (both languages)
  content-wants.js, content-speak.js  je voudrais / ik wil graag, speaking and understanding
  content-words-fr.js, content-words-nl.js  word lessons (the first one defines W())
  content-grammar-extra.js imperative (both languages), French y and en, Dutch die / dat
  content-grammar-a2.js  yesterday (A1), depuis / al, qui / que, futur simple, adverbs, zullen, om te, er, diminutives
  content-grammar-plus.js extra A1–A2 grammar (c'est/il est, il faut, tonic pronouns, passé composé vs imparfait; Dutch spelling, staan/liggen/zitten, TMP & verb clusters, modal particles, verb+preposition, passive worden)
  content-words-a2.js   word lessons of the three errand stages, both languages at once (defines W2())
  content-numbers.js    numText() and the lists of numbers, prices and times for "numbers by ear"; loads first
  content-drills.js     sentence drills per lesson: drill(ids, rows)
  content-path.js     the learning path: lesson order and stage headings per language
  content-stories.js  stories per stage: story(id, stages, title, lines, questions, new words)
  content-stories-a2.js stories of the errand stages
  content-roles.js, content-roles-a2.js  role-plays per stage: role(id, stages, title, scene, turns)
  content-questions.js  quick answers per stage: ask(stages, rows)
  content-sounds.js     sound training
  content-forms.js      interactive Belgian forms (course registration, town hall registration)
  content-cando.js      per stage: what you can do, and the writing task of its checkpoint
tools/                check.mjs, vocab.mjs (only taught words), audio.mjs
```

Load order matters: `content-numbers.js` and `content-fr.js` first, `app/core.js` through `app/views.js` last (see `index.html`).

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

`teach:[[word, en, pt]]` (optional) lists forms and small words the lesson also introduces; they appear under its word cards.

Exercise pools (conjugation drills, gap-fills, correct-or-not items) are generated automatically from this data. Sentence drills are written by hand in `content-drills.js` (at least 5 for a lesson that has them); the format of each activity is explained at the top of its file.

Then check the content and record its audio:

```
node tools/check.mjs      # format, counts, no Portuguese in English text, no Brazilian forms
node tools/vocab.mjs                       # words used before they are taught (must be 0 everywhere; --json for scripts)
node tools/vocab.mjs --taught-before <id>  # list prior lessons and words already taught before <id>
node tools/audio.mjs      # records the new sentences
```

A **word lesson** is one `W(lang, id, title, meaning, rows, reading)` call with 8–20 rows `[word, en, pt, sentence, en, pt]`. The formats of stories and role-plays are explained at the top of their files.

## Running it

It's a static site with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To publish with **GitHub Pages**: Settings → Pages → Deploy from branch → `main` / root.

## Audio

Every word and sentence in the lessons has a pre-recorded clip in `audio/<lang>/<id>.mp3`, spoken by one female Belgian voice per language (French: Charline, `fr-BE`; Dutch: Dena, `nl-BE`). `audio/index.js` lists the clips that exist.

Reading texts and stories with dialogue are not read by one voice. `speech.js` splits them into narration and lines, finds who says each line (`Ana : « … »`, `Rui demande : « … »`, `Elle répond : « … »`, `« … » demande Inge.`) and gives each person a voice: men the male Belgian voice (Gerard / Arnaud), and extra speakers real European French voices in French (Ariane, Yvette, Yves) or gentle pitch shifts on the Flemish voices in Dutch. Names in front of a line are not read out. Each line is its own clip. When a new name or job speaks, add it to `NAMES` or `ROLES` in `speech.js`; `tools/check.mjs` reports speakers it cannot place. Text without a clip (for example Claude's "more examples") falls back to the browser's French/Dutch voice.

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
