# Notes for Claude working on Samen

Samen is a static web app (no build step) for learning **Belgian French** and **Flemish Dutch**. It was first built as a Claude artifact and is now hosted on GitHub Pages (`ncarreiro7/langApp`). See README.md for the structure and the lesson data format.

## The learner and the goal
- The owner is Portuguese (from Portugal). He also speaks English, knows a little French and a tiny bit of Dutch, and switches between FR and NL as he likes.
- The goal is to read, write and speak with confidence at **A1–A2**, almost ready for B1. It is **not** a gamified app: no streaks or points-chasing. Reviews exist to revisit grammar.
- Translations and explanations appear in **European Portuguese (pt-PT)** or English, chosen in Settings.

## Language rules (important)
- Portuguese must be **pt-PT**, never Brazilian: comboio, autocarro, elétrico, ementa, casa de banho, telemóvel, pequeno-almoço, "tenho de", enclitic pronouns ("ajudar-me", "levanto-me"). Use **"estar a + infinitivo"**, never the gerund ("estou a aprender", not "estou aprendendo").
- French is Belgian: septante, nonante (but quatre-vingts), déjeuner = breakfast, dîner = lunch, souper = dinner, GSM, kot, une farde.
- Dutch is Flemish usage: goeiedag, gsm, frietjes, dagschotel, hebt u, ginder, goesting, job.

## Lesson design rules the owner asked for
- **One verb, one table**, with columns Subject / Sujeito | Verb / Verbo, and a translation under every cell.
- Each **irregular verb has its own lesson**. Regular verbs can share a lesson, with one table per verb.
- Lesson flow: 1 Intro → 2 Rules → 3 Vocabulary → 4 Practice → final reading test (short text + short-answer questions; pass = 2/3). There is no Examples tab: the intro carries the examples (lessons without `g` still show the old Examples tab until they get one). `x` is still needed for practice.
- **Intro** (`L.g`), built for easy reading: *what* it is (1–2 sentences), *when* to use it (2–4 items), *how* it works (2–3 items), *watch* out: exceptions and traps (1–4 items). Each item is one short explanation line `[en, pt, examples, cols?]`; examples never go inside the text. They render as a table like the verb tables (sentence in bold, translation underneath, speaker): `[sentence, en, pt]`, or `[sentence, false]` for a wrong form (struck through, no audio). *How* items give `cols` (column headings, e.g. Subject / être / Description) and each example is a row of parts `[[part, en, pt], ...]` (a plain string part has no translation). `cmp` is a Portuguese-only list `[[pt, examples]]`; it shows only when translations are set to Português.
- **Rules** (`L.i`) use the same item format as the intro: one short rule per item, examples in a table underneath, then the verb tables (`cs`) and other tables (`tb`).
- French *je / j'*: never show both. `subjAt()` in `app.js` picks *je* or *j'* from the verb form, and a note under the table explains the rule when *j'* is used.
- **English text never refers to Portuguese** (no "sou português", "= não falo", "unlike Portuguese"). Comparisons with Portuguese go only in the pt strings and in `cmp`. Markup: `*bold*` for target-language words, `~wrong form~` for a form that is incorrect (shown struck through).
- Vocabulary: opposites are **separate cards** shown next to their pair (never inside the same card), each with its own speaker button. Tapping a card shows example sentences with audio; every example must have a translation (reading-text sentences are not used as examples). No duplicate words anywhere: cards, matching or options.
- Exercises are **random every run** (no "avoid what was seen last time"). Pools are generated from lesson data in `app.js` (`pools()`): conjugation drills for every subject, gap-fills, correct-or-not sentences, matching, meaning ↔ word, opposites, build, write, dictation, speak.
- "Write it" and "Speak" use only the lesson's own sentences (`L.b`, `L.x`), never extra example sentences with untaught words. They offer a "Mostrar palavras" hint.
- Wrong answers must **explain**: what was chosen, the right answer, the full sentence and its translation, and why (for verb forms: which subject the chosen form belongs to). There is a "Rever a regra" button that opens the rules.
- Colours: **red only for wrong, green only for right**, and every answer is also marked ✓ / ✗. Neutral or yellow for everything else (progress bar, focus rings, primary buttons).
- Answer fields set the target language and switch off autocorrect. An accent bar sits under each field.
- Voice: one fixed voice per language, **female** preferred, Belgian if available. No Canadian French. Never fall back to English pronunciation. Audio plays only when the user presses a speaker button.

## Audio and speech
- Speaker buttons play pre-recorded clips first (`audio/<lang>/<id>.mp3`, Belgian female neural voices, listed in `audio/index.js`), then the browser voice, then Claude's voice.
- **After any change to lesson text, run `node tools/audio.mjs`** and commit `audio/` with the content. It records only missing clips and removes unused ones. The text collection in `tools/audio.mjs` mirrors what `app.js` speaks (word cards, opposites, `x`, `b`, filled `f`, sentence table cells, reading text, `WEX`): if you make the app speak a new kind of text, add it there too. `audioKey`/`audioId` must stay identical in both files.
- The "Speak" button uses Claude's dictation inside Claude. Outside it: the browser's SpeechRecognition (`webDictation()` in `app.js`) in Chrome, Edge and Safari, and on-device Whisper (`whisperDictation()` in `whisper.js`, same interface plus the states `loading`, `transcribing`, `nospeech`, `failed`) everywhere else (Brave, Opera, Firefox). `coi.js` is a service worker that only adds cross-origin isolation headers to the page so Whisper can use several cores; it is registered only when Whisper is in use. Don't add cross-origin resources that would break under `Cross-Origin-Embedder-Policy: credentialless` (they need CORS or must be no-cors without credentials).

## Claude-only features
`app.js` uses `window.claude.use('tts' | 'dictation' | 'sample')` when it runs as a Claude artifact (Claude voice, speech-to-text in fr/nl, conversation role-play, "more examples"). Outside Claude these return nothing and the app falls back to the recorded clips, the device voice and the browser's speech recognition (or the keyboard microphone). Keep that fallback working.

## Checking changes
- Content check: run `node tools/check.mjs` (or with lesson ids). It also flags English text that mentions Portuguese and common Brazilian forms. Every lesson needs `g` (what, when, how, watch, cmp), `v` ≥ 4, `x` ≥ 2, `b` exactly 2, `f` exactly 3 (each containing `___`, first option correct), `tf` exactly 3 (4 fields each), reading with `en`, `pt` and questions of 4 fields; verb tables must have one form per `SUBJ` row; `OPP` keys must exist as vocabulary entries.
- Open `index.html` in a phone-sized browser window (about 390 px wide) and click through a lesson in each language before committing.
