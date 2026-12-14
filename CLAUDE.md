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
- Lesson flow: 1 Intro (key idea compared with Portuguese) → 2 Rules → 3 Vocabulary → 4 Examples → 5 Practice → final reading test (short text + short-answer questions; pass = 2/3).
- Vocabulary: opposites are **separate cards** shown next to their pair (never inside the same card), each with its own speaker button. Tapping a card shows example sentences with audio. No duplicate words anywhere: cards, matching or options.
- Exercises are **random every run** (no "avoid what was seen last time"). Pools are generated from lesson data in `app.js` (`pools()`): conjugation drills for every subject, gap-fills, correct-or-not sentences, matching, meaning ↔ word, opposites, build, write, dictation, speak.
- "Write it" and "Speak" use only the lesson's own sentences (`L.b`, `L.x`), never extra example sentences with untaught words. They offer a "Mostrar palavras" hint.
- Wrong answers must **explain**: what was chosen, the right answer, the full sentence and its translation, and why (for verb forms: which subject the chosen form belongs to). There is a "Rever a regra" button that opens the rules.
- Colours: **red only for wrong, green only for right**, and every answer is also marked ✓ / ✗. Neutral or yellow for everything else (progress bar, focus rings, primary buttons).
- Answer fields set the target language and switch off autocorrect. An accent bar sits under each field.
- Voice: one fixed voice per language, **female** preferred, Belgian if available. No Canadian French. Never fall back to English pronunciation. Audio plays only when the user presses a speaker button.

## Claude-only features
`app.js` uses `window.claude.use('tts' | 'dictation' | 'sample')` when it runs as a Claude artifact (Claude voice, speech-to-text in fr/nl, conversation role-play, "more examples"). Outside Claude these return nothing and the app falls back to the device voice and the keyboard microphone. Keep that fallback working.

## Checking changes
- Content check: every lesson needs `v` ≥ 4, `x` ≥ 2, `b` exactly 2, `f` exactly 3 (each containing `___`, first option correct), `tf` exactly 3 (4 fields each), reading with `en`, `pt` and questions of 4 fields; verb tables must have one form per `SUBJ` row; `OPP` keys must exist as vocabulary entries.
- Open `index.html` in a phone-sized browser window (about 390 px wide) and click through a lesson in each language before committing.
