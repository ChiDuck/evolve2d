# 02 — Seasons, Calendar, and Trait Modifier Registry

Status: resolved
Blocked by: 01

## Goal

Port canonical `seasons.js` calendar/weather cycles and build the canonical **Trait** Modifier Registry covering all M1.1 economic, cost, yield, seasonal, and `Morale` rules for the 30 `Grassland`/`Standard` **Species**.

## Tasks

- Create `src/systems/seasons.js` advancing `city.calendar` on `longLoop` (day, year, 4 seasons, weather, temperature, moon phase) and exposing canonical seasonal food/morale modifiers.
- Create `src/data/traits.js` and `src/systems/traits.js` mapping canonical **Trait** IDs to M1.1 modifiers (including `carnivore`, `herbivore`, `sappy`, `kindling_kindred`, `detritivore`, `creative`, `studious`, `high_pop`, `fast_growth`, `cold_blooded`, `small`, `large`, `strong`, `weak`, `optimistic`, `pessimistic`, etc.) and flagging M1.2-deferred traits cleanly.
- Add Vitest unit tests verifying seasonal transitions and species-specific resource/economy overrides (`Ent`, `Plant`, `Carnivore`, `Human`).

## Acceptance Criteria

- Pure JS modules in `src/systems/` with zero DOM/canvas imports.
- Parity tests confirm distinct economic rules for `Carnivore`, `Plant (Sappy)`, `Ent (Kindling Kindred)`, and `Humanoid`.

## Comments

- Merged `m1-1/issue-02` into `feat/m1-1-planetary-core` (`--no-ff`). Verified `npm run lint`, `npm test` (8 test files, 34 tests passed), and `npm run build` all pass.
