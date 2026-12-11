# 03 — Planetary Resources, Jobs, Morale, and Crafting

Status: ready-for-agent
Blocked by: 01, 02

## Goal

Implement canonical **Planetary** raw & crafted resources, job allocation (`jobs.js`), population growth, base `Morale`, and manual gathering/crafting commands.

## Tasks

- Define canonical M1.1 resources in `src/data/resources.js` (raw: `Food`, `Lumber`, `Stone`, `Furs`, `Copper`, `Iron`, `Cement`, `Coal`, `Knowledge`, `Money`; crafted: `Plywood`, `Brick`, `Wrought Iron`).
- Define canonical M1.1 jobs & crafting recipes in `src/data/jobs.js` and `src/data/recipes.js`.
- Implement pure `src/systems/planetaryEconomy.js`: `fastLoop` production/consumption (including citizen food upkeep, craftsman auto-crafting), `midLoop` caps & `Morale` recalculation, `longLoop` population growth, and manual gather/craft helpers (`count = 1` for UI, `count = 3..7` for active **Diorama** clusters).
- Expose player commands in `src/actions/planetary.js`.

## Acceptance Criteria

- Vitest parity tests verify job yields, citizen food consumption, `Morale` scaling, craftsman auto-crafting, and `Species` overrides.
