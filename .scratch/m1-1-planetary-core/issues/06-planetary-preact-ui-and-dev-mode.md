# 06 — Planetary Preact UI and Dev Mode Extensions

Status: resolved
Blocked by: 01, 02, 03, 04, 05

## Goal

Build the **Planetary** Preact UI (grouped `ResourceBar` with inline quick-craft, 4 management tabs, live season/weather/tier header) and extend `DevModePanel` for **Planetary** QA review.

## Tasks

- Upgrade `src/ui/ResourceBar.jsx` to group **Raw Resources** and **Crafted Materials** with inline `+1` craft buttons on crafted pills and `MAX` cap warnings.
- Upgrade `src/ui/TopBar.jsx` to show active **Settlement Tier**, season, weather, population, and `Morale` during **Planetary**.
- Build `src/ui/CityPanel.jsx`, `src/ui/JobsPanel.jsx`, and `src/ui/ResearchPanel.jsx` and wire the 4-tab layout in `src/ui/App.jsx` automatically upon **Sentience**.
- Extend `src/systems/devTools.js`, `src/actions/devTools.js`, and `src/ui/DevModePanel.jsx` (`VITE_DEV_MODE=true`) with **Planetary** presets (`Fill Resources`, `+5 Citizens`, `Unlock Civilized`, `Unlock Discovery`, `Trigger Event`).

## Acceptance Criteria

- Switching `VI` ↔ `EN` updates all **Planetary** tabs immediately; SSR smoke tests cover both `Prehistoric` and `Planetary` views.
- Dev Mode controls remain completely hidden when `VITE_DEV_MODE` is not `true`/`1`.

## Comments

- Merged `m1-1/issue-06` into `feat/m1-1-planetary-core` cleanly without conflicts.
- Verified `App.jsx` passes `onGatherResource` and `onInspectEvent` cleanly to `DioramaCanvas.jsx`.
- Verified `npm run lint`, `npm test` (13 test files, 73 tests passed), and `npm run build` all pass.
