# 04 — Planetary Buildings, Settlement Tier, and 3-Era Tech Tree

Status: resolved
Blocked by: 01, 02, 03

## Goal

Port canonical `primitive` → `civilized` → `discovery` buildings (`city`) with exact **cost creep**, **Settlement Tier** progression (`Camp` → `City`), and the 3-era tech tree (`tech.js`).

## Tasks

- Define M1.1 buildings in `src/data/buildings.js` (housing, storage, gathering, crafting, knowledge, morale/entertainment, species variants like `lodge`, `smokehouse`, `compost`) with canonical base costs and `costCreep` multipliers.
- Define core `primitive` → `civilized` → `discovery` technologies in `src/data/tech.js` with exact `reqs`, costs, and unlock grants.
- Implement `computeSettlementTier(state)` (`Camp` → `Hamlet` → `Village` → `Town` → `City`) and purchase/research execution in `src/systems/planetaryBuildings.js` & `src/systems/research.js`.
- Add Vitest parity tests covering cost creep, unlock chains from `primitive` through `discovery`, and `Settlement Tier` transitions.

## Acceptance Criteria

- A headless simulated run can progress from **Sentience** (`Camp`) through `primitive`, `civilized`, and `discovery` eras to `City` with all parity tests passing.

## Comments

- Merged `m1-1/issue-04` into `feat/m1-1-planetary-core` cleanly (`--no-ff`, no conflicts).
- Verified `npm run lint` (0 errors), `npm test` (11 test files, 64 tests passed), and `npm run build` (33 modules transformed, production bundle built).
