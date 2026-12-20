# Notes for Claude working on Introduction to Languages

A static web app (no build step) that teaches **Belgian French** and **Flemish Dutch** from zero to a solid **A2**, ready to start B1. Hosted on GitHub Pages (`ncarreiro7/langApp`); it can also run as a Claude artifact. It was formerly called "Samen": storage keys (`samen3.*`) and file comments keep that name so saved progress survives.

README.md describes the file structure, the lesson data format, audio and speech for people. This file holds the rules. If the two disagree, check the code, then fix whichever is wrong.

## 1. Goal and learner
- **Goal:** read, write, listen and speak with confidence at A1–A2, and manage alone at the *gemeentehuis* / *commune*, the doctor, work and the shops: understand basic questions and answer back at once. As fast as possible, so every minute must teach. Not a game: no streaks, points or rewards.
- **Owner:** Portuguese (Portugal), speaks English, knows a little French and a tiny bit of Dutch, switches between FR and NL freely. Progress stays in this browser (no accounts, no sync).
- **Design for the weakest learner:** someone with no French or Dutch, who does not know grammar terms, forgets quickly, gives up when confused and has 10 minutes on a phone. If a lesson works for them, it works for everyone.
- Explanations are in **European Portuguese** or English, chosen in Settings (translations can also be off).

**When rules pull in different directions, this order decides:**
1. The language is correct (Belgian / Flemish, pt-PT).
2. The learner can understand it with what was already taught.
3. The learner has to recall and produce, not only recognise.
4. The lesson is short.
5. It looks good.

## 2. How a weak learner succeeds
Check every new lesson and feature against these.

1. **One new idea per lesson.** Split rather than overload.
2. **Nothing untaught.** Examples, exercises and readings use only words *and grammar* from this lesson or earlier ones in `PATH`. A needed phrase that breaks this is taught as a fixed block (`g.key`, `v` or `L.teach`), without explaining its grammar.
3. **Words first.** A word lesson comes just before the grammar lessons that use its words.
4. **Plain explanations.** One short sentence per item, everyday words, an example straight after. Explain a grammar term the first time it appears, or avoid it.
5. **From easy to hard, and hear before you read:** see and hear → recognise (match, choose) → recall (type from memory) → use in a sentence → understand a text.
6. **A mistake is always a lesson:** say what was wrong, what is right and why, then ask again a few steps later. Never leave a learner stuck: every production exercise has a hint or a way to continue.
7. **Progress needs proof.** A lesson is mastered only by passing it (section 4). Never lower a pass mark to make a lesson easier: fix the lesson.
8. **Nothing is learned once.** Practice mixes the new rule with older ones. Everything mastered enters spaced review, and new lessons reuse earlier words.
9. **All four skills** in every lesson: reading, writing, listening, speaking. A missing microphone or voice never blocks progress.
10. **Useful in Belgium this week:** focus vocabulary and examples on **groceries**, **restaurant**, **services** (municipality / commune / gemeente, doctor, house maintenance, police, car, house cleaning), and **office** (rooms, meetings, chit-chat, duties, obligations, must-dos, dailies). No artificial sentences.

**Why it works this way** (research behind the design; keep these when you change something):
- *Spaced retrieval* beats re-reading: reviews at growing intervals, answers typed or said from memory.
- *A short explicit rule plus a lot of use* beats rules only or exposure only: one rule, then about 15 exercises.
- *Mixing* (interleaving) helps grammar most: drills of earlier lessons appear in later ones (`lessonSteps()`).
- *Saying the same thing again, faster*, builds fluency: role-play round 2, "Same questions again" in quick answers.
- *Whole phrases* first: what people say at the counter is learned as a block.
- *Correction at once, with the reason*, then another try.

## 3. Language rules
- **Portuguese is pt-PT, never Brazilian:** comboio, autocarro, elétrico, ementa, casa de banho, telemóvel, pequeno-almoço, **"holandês"** (never "neerlandês"), "tenho de", enclitic pronouns ("ajudar-me", "levanto-me"), **"estar a + infinitivo"** ("estou a aprender", never "estou aprendendo").
- **French is Belgian:** septante, nonante (but quatre-vingts), déjeuner = breakfast, dîner = lunch, souper = dinner, GSM, kot, une farde.
- **Dutch is Flemish:** goeiedag, gsm, frietjes, dagschotel, hebt u, ginder, goesting, job.
- **English explanations never refer to Portuguese** (no "= não falo", no "unlike Portuguese"). Comparisons go only in the pt strings and in `cmp`. Translating a sentence about a Portuguese person ("I'm Portuguese") is fine.
- Nouns are always taught **with their article**.
- French *je / j'*: never show both. `subjAt()` in `app/core.js` picks one from the verb form, and a note under the table explains *j'*.
- Markup: `*word*` = target-language word (shown in italics or bold), `~word~` = wrong form (struck through).

## 4. Learning path and lessons
The Course order (grammar, verbs, and situations) is in `PATH` in `content/content-path.js`, while standalone word lessons (`…-w-…`) live in `PACKS` (shown in the *Vocabulary packs* tab on the home screen). Every lesson appears in either `PATH` or `PACKS` exactly once, and each stage/group has one level only.

### Kinds of lesson
| | Word lesson (`…-w-…`, `words:true`) | Grammar or topic lesson |
|---|---|---|
| Teaches | 8–20 common words on one theme | one rule, verb or situation |
| File | `content-words-fr.js`, `content-words-nl.js` (`W()`); A2: `content-words-a2.js` (`W2()`, both languages in one row) | other `content/*.js` |
| Pages | Vocabulary → Practice | Lesson → Vocabulary → Practice |
| Needs | one sentence per word that contains it, reading with 2+ questions | the fields below |

- **Stage 1** (*First words*, `content-stage1.js`): eight very short lessons per language: hello & goodbye → my name → please & thank you → where I'm from → where I live → alphabet → numbers 0–20 → numbers 20–1000. About 10 rule points, 40 different words and a 30-word reading at most.
- Keep later A1 readings under about 70 words. A2 readings should grow beyond that, towards 120.
- **Verbs:** one verb, one table (Subject | Verb, a translation under every cell). An irregular verb gets its own lesson. Regular verbs share a lesson, one table per verb. Two or three irregular verbs share a lesson only when learning them together is the point: same pattern (*partir / sortir / dormir*) or easily confused (*savoir / connaître*, *doen / maken*, *weten / kennen*).

### Passing and reviewing (as built in `app/exercises.js` and `app/core.js`)
- **Practice** is drawn at random on every run from pools generated from the lesson (`pools()`, `lessonSteps()`, `wordSteps()`); do not avoid what was seen last time. A missed exercise comes back a few steps later, at most twice, and only the first answer counts for the score. Outside Claude, practice closes with a second sentence-assembly exercise (`doBuild`) rather than an ungraded free-life sentence (inside Claude, `doOwn` still runs with AI correction), then the final test: listen with the text hidden (from stage 2 on), read, answer.
- **Mastered** = final reading test ≥ 2/3 **and** ≥ 60 % of the exercises right the first time.
- **Failed:** the first button practises only what was missed; after two failures the app also offers the lesson before.
- **Reviews are not random:** each word (`w:<word>`) and verb (`c:<verb>`) has its own box in `samen3.items`, due after 1, 3, 7, 16, 35, 90 days. Right when due = one box up; wrong = two boxes down, due tomorrow; a hint, a skip or a failed recording = same box, tomorrow. Higher boxes ask harder: choose → type → use in a sentence. Missed verb persons are asked first. Lessons keep their own box for grammar (gap-fill, drill, sentence). Every review ends with a number by ear and two quick answers.
- **Never rename a lesson id, a vocabulary entry or a verb without reason:** progress, `OPP` and `WEX` are keyed by the exact text, so the learner loses that memory.

### Drills and the activities of a stage
| | File | Rule |
|---|---|---|
| **Drills**: change a sentence (negative, question, past, polite, word order…) | `content-drills.js` | at least 5 rows; give every common right answer after `|`; needed in each lesson whose rule changes a sentence |
| **Quick answers**: hear a question, answer at once | `content-questions.js` | questions people in Belgium really ask; any answer with the `need` words passes; `""` when it can't be checked |
| **Sounds**: tips, then "which one do you hear?" | `content-sounds.js` | real words only; 4+ pairs |
| **Numbers by ear** | `content-numbers.js` | prices, times and numbers, typed in digits |
| **Checkpoint**: one per stage, a longer one at the end of A1 and A2 | `content-cando.js` | what the learner can do + one message to write; no multiple choice; pass at 75 % |

None of them blocks the path. Free writing is compared with a model and a checklist, not marked (inside Claude it can be corrected).

### Stories and role-plays (`content-stories*.js`, `content-roles*.js`)
Every stage ends with 2–3 stories and usually 1–4 role-plays. They are optional, never block the path and don't change the memory of words. French and Dutch tell the same scene, so they share the translations.
- **Story:** 40 words in stage 1, about 80–150 later. Listen with the text hidden (*Show text and translation* stays available) → 3 choice questions → read line by line → the remaining questions. Each question points to the line with its answer, shown after every reply. At most 5 new words, listed before listening.
- **Role-play:** 4–5 turns. The task asks, in the learner's language, for exactly the words in `need`; any answer with those words passes. Round 2 is faster, with sound only.
- Only words *and grammar* taught by the end of the stage (`vocab.mjs` checks the words).
- Their sound starts with a button that says so (Play, Start, Continue).

### The lesson page
One page with section links: **What it is → Conjugation / Key forms → When it's used → The rule → Watch out**, followed by folded sections (**Sentence patterns**, **Examples to hear**, **Compared with Portuguese**). Verb tables (`cs`) and key form tables (`tb`) sit prominently right after *What it is* in a highlighted hero card so they stand out. *Examples to hear* shows the first three `x` sentences of up to 8 words, so put clear examples of the rule first in `x`. An example already shown higher up is not repeated, so give each section its own.

| Field | Content |
|---|---|
| `g.what` | one or two sentences. With `key`: one short definition |
| `g.key` (optional) | phrases to learn (greetings, likes, time…): 2–5 groups `[labelEn, labelPt, [phrase, …]]`. Never list many phrases in `what` |
| `g.when` | 2–4 items |
| `g.how` | 2–3 items, each with `cols` and examples split into parts |
| `i` | the rule, 1+ items; then verb tables `cs`, other tables `tb` |
| `g.watch` | 1–4 exceptions and traps |
| `g.cmp` | 1–3 Portuguese-only items `[pt, examples]`, shown only in Portuguese mode |
| `v`, `x`, `b`, `f`, `tf` | 4+ words, 2+ sentences, exactly 2, exactly 3 (with `___`, right option first), exactly 3 |
| `r` | reading: `t`, `en`, `pt`, `q` = `[question, en, pt, [accepted keywords]]` |

- **Items** are `[en, pt, examples, cols?]`: one short explanation line, examples never inside it. An example is `[sentence, en, pt]`, or `[sentence, false]` for a wrong form (no audio). With `cols`, it is a row of parts `[[part, en, pt], …]` (a plain string has no translation), and the last part ends with . ? or !
- An item starting with a short label (`Arriving: …`) shows the label on its own line.
- **Lists to learn by heart** (numbers, letters): one short rule per item, with its complete list as examples, one entry per row, so every entry has a speaker.
- `teach` (optional): `[[word, en, pt], …]`, forms and small words the lesson also introduces, listed under its word cards. A plain string in it only tells `vocab.mjs` that the word is explained elsewhere on the page.
- Each `tf` explanation says why, not only "wrong".

### Vocabulary
- Each word has a speaker button. Tapping a card shows example sentences with audio and translation (never reading-text sentences).
- Opposites (`OPP`) are separate cards next to their pair. Extra examples go in `WEX`.
- No word appears twice in the same card list, matching exercise or set of options. A word may return in a later lesson: it keeps one shared memory.

### Reading texts
- One plain string. Put speech inside `« »` in French, Dutch and Portuguese, and `'…'` in English. `'…'` still works in older Dutch texts, but not in new ones: it clashes with *'s* and *'t*.
- **Script** (first stages, 2–4 lines): only `Name : « line »` pairs (Dutch `Name: « line »`), shown with the names in a column.
- **Story:** narration with its verb and a colon, then the line: `Il répond : « Très bien. »`, `Pedro vraagt: « Kom je mee? »`.
- `dialogueHTML()` does the layout, the dashes, the Dutch ‘ ’ and the French non-breaking spaces. `speech.js` decides what is a script and who says each line: the narrator reads the narration, each person gets their own voice, names before a line are not read. A new speaker's name or job goes in its `NAMES` / `ROLES` (`check.mjs` reports unknown ones). Story speakers are French labels; Dutch stories show `WHO_NL`.
- Questions test understanding and short-sentence production (subject + finite verb), not strict spelling. List every reasonable answer keyword in `q[3]` (including affirmative/negative predicate words for yes/no questions).

## 5. Exercises and feedback
- *Write it* and *Speak* use only the lesson's own sentences (`b`, `x`), never `WEX`, and offer "Mostrar palavras".
- **Wrong answers explain:** what was chosen, the right answer, the full sentence with translation, and why (for a verb form, which subject it belongs to), plus "Rever a regra".
- **`judge()` decides typed sentences.** Right too: another correct word order, *tu / vous* and *nous / on* or *je / u* when the translation doesn't tell them apart. Wrong: a verb form, an ending, an article, mixed polite and informal. One slipped letter inside a word is "almost". The button "My answer means the same" takes an exercise out of the score.
- Be fair: missing accents count as "almost", a missing article (or *een* for *de/het*) is accepted with a reminder and returns tomorrow without advancing its review box, a wrong article is wrong, another taught word with the same meaning is accepted, and *Speak* never counts as a mistake in the learner's memory.
- Answer fields set the target language, switch off autocorrect and have an accent bar.

## 6. Look and sound
- **Red only for wrong, green only for right**, always with ✓ / ✗. Blue primary or neutral for everything else. No yellow.
- **Material Design 3:** colours only through the role tokens at the top of `index.html` (`--primary`, `--pc`, `--sc`, `--tc`, `--c-*`, `--err*`, `--ok*`, with `light-dark()`), never hard-coded hex. Roboto, headlines weight 400, emphasis 500, pill buttons, 12–16 px cards, 28 px sheet corners, state layers.
- Phone first (about 390 px wide).
- **Voice:** one fixed voice per language, female, Belgian if available. In dialogues (reading texts, stories) each person speaks with their own voice: the Belgian male voice, plus real European French voices (`fr-CH-ArianeNeural`, `fr-FR-YvetteNeural`, `fr-FR-YvesNeural`) for French and gentle pitch shifts on the Flemish voices for Dutch (slots in `speech.js`, recorded by `tools/make_audio.py`). No Canadian French, never English pronunciation. Outside exercises, sound plays only when the learner presses a speaker button; during exercises, **Auto-play audio** (`samen3.autoplay`, on by default, switchable in Settings) automatically plays listening prompts (`doHear`, `doDict`, `doNum`, `doQA`, `doPair`) and reads the pre-recorded answer aloud after a right reply (replacing the `ok` tone; conjugations skip auto-play, and wrong answers keep the `bad` tone with a speaker button to tap).
- **Answer sounds** (`sfx()`, can be turned off): soft, short tones for wrong answers, matched pairs, lesson passed, and right answers that have no spoken auto-play. No buzzers, nothing like a game reward.

## 7. Audio, speech and Claude
- Speaker buttons try the recorded clip (`audio/<lang>/<id>.mp3`), then the browser voice, then Claude's voice. If the app speaks a new kind of text, add it to `tools/audio.mjs` too. `audioKey` / `audioId` (and the voice slot in the id, `clipFor()`) must stay identical in `app/audio.js` and `tools/audio.mjs`. A dialogue on screen is registered in `PLAN`, so every button that says it plays its parts one after the other.
- **Speak:** Claude's dictation inside Claude; `webDictation()` in Chrome, Edge and Safari; on-device Whisper (`whisper.js`, same interface plus the states `loading`, `transcribing`, `nospeech`, `failed`) in Brave, Opera and Firefox.
- Whisper gets the target sentence as its prompt, otherwise it mishears even clear speech. The prompt is dropped when the recording never rises above the background, because on noise alone Whisper writes out the prompt. Keep both.
- `coi.js` adds cross-origin isolation so Whisper can use several cores; it is registered only when Whisper is in use. New cross-origin resources must work under `Cross-Origin-Embedder-Policy: credentialless`.
- `window.claude.use('tts' | 'dictation' | 'sample')` exists only inside Claude. Everything needed to learn and pass must work without it.

## 8. Workflow for every change
1. Run `node tools/vocab.mjs --taught-before <id>` to see prior lessons and taught words (only read adjacent lesson files when you need their exact structure or grammar).
2. Write or change it, following sections 2–5.
3. `node tools/check.mjs [ids]`: must print `Content OK`. New fields or lesson kinds get a check there.
4. `node tools/vocab.mjs <id>`: **0 untaught words** in every lesson you touch, with no new ones in later lessons (`node tools/vocab.mjs` for the summary, `--strict` to exit 1). Teach the word or choose another sentence; don't loosen the tool to hide it. It checks words only (A1 and A2, drills, quick answers, stories, role-plays), so check the grammar yourself.
5. Change `?v=<date + letter>` on **all** local scripts in `index.html`, or browsers mix old and new files.
6. `node tools/audio.mjs` after changing lesson text, and commit `audio/` with it (needs `pip install edge-tts`). It records only what is missing. The *Lesson audio* GitHub Action does the same on push.
7. Open the app at 390 px and do the changed lesson to the end, in each language affected, in Portuguese and English, with at least one wrong answer.
8. Read it once as the weakest learner: is there any word, term or step they would not understand?
9. Update README.md if the structure, the format or the flow changed.
10. Commit and push verified changes to `main` automatically (no need to ask first).

## 9. What "A1–A2 done" means
A level is complete when a learner who has mastered its lessons can do this without help:

- **A1:** introduce themselves and others, ask and answer simple questions, order and shop, give times, dates and numbers, describe home, family and daily routine, follow simple directions, fill in a simple form.
- **A2:** tell what happened and what they will do, explain a problem at the doctor, the landlord or the commune, make and change an appointment by phone, compare things, give reasons and conditions, write a short message or e-mail, understand a short announcement or conversation.

**Gaps found on 2026-12-16.** Check that each still exists before working on it, and remove it here when solved. Order = priority.
1. About 1,000 words per language: enough for a basic A2. A comfortable A2 is nearer 1,500; add word lessons to the three errand stages first.
2. A2 readings and stories stay under about 140 words. Add announcements, letters from the commune and longer phone calls.
3. Reading texts and stories give each speaker a voice (`speech.js`), but role-plays, quick answers and exercises still use one female voice at one speed. Learners also need men's voices there, faster speech and regional accents (start with the role-plays).
4. Drills exist for about half of the grammar lessons. The others have verb tables or fixed phrases; check which still need them.
5. Pronunciation is trained by ear and by saying sentences; nothing tells the learner which sound was wrong.
6. Outside Claude, free writing and free speaking can only be compared with a model.
7. No French *plus-que-parfait* or *dont*: leave these for B1 unless a text needs them.
