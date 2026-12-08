# 03 — Canonical State, Save Schema, and VI/EN i18n

Status: ready-for-agent

## Goal

Implement the Evolve-aligned canonical `state` schema, `localStorage` + Export/Import persistence, and bilingual `VI` ↔ `EN` localization keyed to upstream `strings.json`.

## Tasks

- Define `createFreshState()` in `src/core/state.js` aligning 1:1 with `pmotschmann/Evolve` core keys (`resource`, `evolution`, `race`, `stats`, plus Evolve 2D metadata: `schemaVersion`, `evolveRefCommit: '3436358dcd03d9f9e071d51ea071e0a78c0322e4'`, `settings.lang`, `settings.dioramaMode`).
- Implement `src/core/save.js`: versioned `localStorage` save/load, migration hook, and Export/Import encoded string (Base64/LZString) with corruption handling.
- Implement `src/i18n/` (`loc(key, variables)` matching `.ref/evolve/src/locale.js` `%0`/`%1` interpolation):
  - Extract M1.0 `EN` keys 1:1 from `.ref/evolve/strings/strings.json`.
  - Author `VI` overlay using exact canonical terms from [GLOSSARY.md](../../../GLOSSARY.md) with `EN` fallback.

## Acceptance Criteria

- Unit tests verify save/load/export/import round-trip and malformed payload rejection.
- Unit test verifies 100% of active M1.0 `EN` keys have a corresponding `VI` entry and valid `%0`/`%1` placeholders.

## Comments

- Implemented and verified (`npm run lint`, `npm test`, `npm run build` all pass).
