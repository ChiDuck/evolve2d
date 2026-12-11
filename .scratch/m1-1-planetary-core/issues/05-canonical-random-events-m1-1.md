# 05 — Canonical Random Events (M1.1)

Status: resolved
Blocked by: 01, 02, 03

## Goal

Port M1.1-scoped random events from `.ref/evolve/src/events.js` resolving canonically on `longLoop` and emitting visual event descriptors for the **Planetary** **Diorama**.

## Tasks

- Define M1.1 random events in `src/data/events.js` (`inspiration`, `motivation`, `fire`, `ruins`, `mine_collapse`, `brawl`, `chicken_feast`, `meteor`/windfall) with canonical conditions, effects, and localization keys.
- Implement `tickPlanetaryEvents(state, rng)` in `src/systems/events.js` resolving on `longLoop`, logging localized entries, and queueing a transient visual event cue for the **Diorama**.
- Add unit tests verifying deterministic event triggering, canonical rewards/penalties, and visual cue emission.

## Acceptance Criteria

- Events resolve identically in headless Node tests without DOM/canvas dependencies.

## Comments

- Merged `m1-1/issue-05` into `feat/m1-1-planetary-core` via `--no-ff`.
- Verified `npm run lint`, `npm test` (10 test files, 52 tests passed), and `npm run build` all pass cleanly.
