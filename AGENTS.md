---
description: Workspace rules for Introduction to Languages (langApp)
---

# Workspace Rules

Follow the project rules, language conventions, and verification workflow in `CLAUDE.md`.

## Git & Deployment
- **Always commit and push verified changes:** In this repository, once changes are implemented and pass checks (`node tools/check.mjs`, `node tools/vocab.mjs` when content changes, and audio recording when lesson text changes), commit them with a concise message and push to `main` automatically without asking first.
- Do not push if checks fail, edits are incomplete, or a decision still needs user input.
