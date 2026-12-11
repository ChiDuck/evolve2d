# 07 — Interactive 2D Planetary Diorama and Architecture Docs

Status: resolved
Blocked by: 01, 02, 03, 04, 05

## Goal

Build the signature **2D Planetary Diorama** (`src/world/planetary/diorama.js`) with a living parallax settlement, player-steered **Pioneer**, species-adapted seasonal resource clusters (`+3–7`), Visual Economy Telemetry, and live random-event actors, then update [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md).

## Tasks

- Implement `src/world/planetary/diorama.js`:
  - Parallax settlement skyline evolving across **Settlement Tiers** (`Camp` → `Hamlet` → `Village` → `Town` → `City`), sky/lighting/particles reacting to 4 seasons & weather.
  - Player-steered **Pioneer** (pointer/touch or `WASD`/Arrows) with **Genus**-specific visual style harvesting seasonal resource clusters (`+3–7` canonical manual gathers, no direct click-to-collect).
  - Pure `getSpeciesHarvestTypes(state)` & `computePlanetaryClusterEcology(state)` ensuring clusters spawn only for resource types active for the player's **Species** (`Ent`, `Plant`, `Carnivore`, etc.).
  - Visual Economy Telemetry (`MAX` overflowing crates, famine wilted fields, high-`Morale` lanterns) and live visual actors for active random events (clickable to inspect event toast/banner).
- Update `src/ui/DioramaCanvas.jsx` to swap seamlessly between `Prehistoric` and `Planetary` **Diorama** engines based on `state.race.species`.
- Update [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) and add unit tests in `tests/planetary-diorama.test.js`.

## Acceptance Criteria

- `npm run lint`, `npm test`, and `npm run build` all pass cleanly.
- `tests/planetary-diorama.test.js` verifies species-adapted cluster spawning (`Ent` gets zero `Lumber`, `Plant` gets zero `Food`) and ecology scaling.

## Comments

- Merged `m1-1/issue-07` into `feat/m1-1-planetary-core` cleanly (`--no-ff`). Verified `npm run lint`, `npm test` (12 files, 69 tests passed), and `npm run build` all pass.
