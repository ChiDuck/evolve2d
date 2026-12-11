# 01 — Schema v2 Migration and Planetary State Foundation

Status: resolved
Blocked by: none

## Goal

Upgrade save schema to `SCHEMA_VERSION = 2` with seamless `v1 → v2` migration, initialize canonical **Planetary** state sections (`city`, `civic`, `resource`, `events`), and extract M1.1 `VI`/`EN` i18n keys.

## Tasks

- Bump `SCHEMA_VERSION` to `2` in `src/core/state.js` and add `initPlanetaryState(state)` called both on **Sentience** transition and when migrating an already-sentient `v1` save.
- Implement `v1 → v2` migration in `src/core/save.js` preserving all `M1.0` fields without data loss.
- Extract M1.1 `EN` keys verbatim from `.ref/evolve/strings/strings.json` (resources, buildings, jobs, 3-era techs, seasons/weather, events) and add 100%-covered `VI` translations aligned with `GLOSSARY.md`.

## Acceptance Criteria

- `tests/save.test.js` verifies `v1` pre-sentience and post-sentience saves migrate cleanly to `v2`.
- `tests/i18n.test.js` passes with 100% `VI` coverage and placeholder parity.


## Comments

- Merged `m1-1/issue-01` into `feat/m1-1-planetary-core` (`git merge --no-ff`).
- Verified: `npm run lint` passed, `npm test` passed (7 test files, 26 tests), and `npm run build` passed.
