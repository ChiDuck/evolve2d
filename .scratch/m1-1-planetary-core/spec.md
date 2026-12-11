# Spec: M1.1 — Planetary Core

- **Milestone**: M1 (Slice 1 of 4: `M1.0` → `M1.3`)
- **Upstream Reference**: `pmotschmann/Evolve` pinned at commit `3436358dcd03d9f9e071d51ea071e0a78c0322e4` (`v1.4.1`, `.ref/evolve/`)
- **Governing ADRs**:
  - [ADR-0001](../../docs/adr/0001-diorama-projection-over-canonical-simulation.md) — Diorama projection over non-spatial canonical simulation (including active 2D cluster gathering `+3–7`)
  - [ADR-0002](../../docs/adr/0002-heartbeat-worker-with-main-thread-simulation.md) — Heartbeat Web Worker with main-thread simulation engine
  - [ADR-0003](../../docs/adr/0003-preact-for-ui-layer.md) — Preact for the UI layer
- **Domain Vocabulary**: [GLOSSARY.md](../../GLOSSARY.md)

## Goal

Deliver a seamless transition from **Sentience** into the **Planetary** stage across the first three canonical eras (`primitive` → `civilized` → `discovery`), featuring 1:1 canonical seasons/weather, Trait modifiers for all 30 **Species**, raw + crafted resources, jobs, `Morale`, **Settlement Tier** (`Camp` → `City`), random events, a 4-tab Preact UI, and a signature interactive **2D Planetary Diorama** with a player-steered **Pioneer**.

## In Scope

1. **Save Schema `v2` & Migration**:
   - Seamless `v1 → v2` migration in `src/core/save.js` so existing `M1.0` saves (including already-sentient runs) initialize **Planetary** state without data loss.
   - Milestone-scoped `EN` keys extracted 1:1 from `.ref/evolve/strings/strings.json` + 100%-tested `VI` overlay aligned with [GLOSSARY.md](../../GLOSSARY.md).
2. **Canonical Seasons, Weather & Trait Modifier Registry**:
   - 4 seasons (`Spring`, `Summer`, `Autumn`, `Winter`), weather, temperature, and moon phase from `.ref/evolve/src/seasons.js`.
   - Canonical **Trait** Modifier Registry covering all M1.1 economic, cost, storage, yield, population, seasonal, and `Morale` modifiers for all 30 `Grassland`/`Standard` **Species** (including `Carnivore`, `Herbivore`, `Sappy`, `Kindling Kindred`, `Detritivore`, `Creative`, `Studious`, `High Pop`, `Cold Blooded`, etc.).
3. **Planetary Economy, Jobs, Buildings & 3-Era Tech Tree**:
   - Raw resources (`Food`, `Lumber`, `Stone`, `Furs`, `Copper`, `Iron`, `Cement`, `Coal`, `Knowledge`, `Money`) + crafted materials (`Plywood`, `Brick`, `Wrought Iron`).
   - Core jobs (`unemployed`, `farmer`/`hunter`, `lumberjack`, `quarry_worker`, `miner`, `cement_worker`, `entertainer`, `professor`, `scientist`, `banker`, `craftsman`) with population growth and base `Morale`.
   - `primitive` → `civilized` → `discovery` buildings with exact canonical **cost creep** and **Settlement Tier** progression (`Camp` → `Hamlet` → `Village` → `Town` → `City`).
   - Canonical M1.1 random events (`events.js`) resolving on `longLoop`.
4. **Preact UI & Dev Mode**:
   - Grouped `ResourceBar` (Raw vs Crafted with inline `+1` quick-craft triggers and `MAX` indicators).
   - 4 **Planetary** management tabs (`City`, `Jobs & Craft`, `Research`, `Log`).
   - `DevModePanel` (`VITE_DEV_MODE=true`) extended with **Planetary** QA presets (`Fill Resources`, `+5 Citizens`, `Unlock Era`, `Trigger Event`).
5. **Interactive 2D Planetary Diorama**:
   - Living parallax settlement evolving visually by **Settlement Tier**, 4 seasons, weather particles, and **Genus** style.
   - Player-steered **Pioneer** (pointer/touch or `WASD`/Arrows) harvesting seasonal resource clusters (`+3–7` canonical manual gathers), spawning **only** resource types active for the player's **Species**.
   - Visual Economy Telemetry (`MAX` warehouses, famine/drought cues, high `Morale` lanterns/festivals) + live visual actors for canonical random events.

## Out of Scope (Deferred to M1.2–M1.3)

- `industrialized` & `globalized` eras, electrical power grid (`Coal Power`, `Oil Power`, `Fission`), `Smelter`, `Factory`, `Trade Routes` (`M1.2`).
- Taxes, `Garrison`, espionage, and the 3 **Foreign Powers** (`M1.2`).
- **ARPA**, **Minor Traits**, **CRISPR**, **Mutual Assured Destruction**, **Challenge Genes**, **Fanaticism**, **Achievements** / **Mastery** (`M1.3`).

## Implementation Issues

1. [01-schema-v2-migration-and-planetary-state.md](./issues/01-schema-v2-migration-and-planetary-state.md)
2. [02-seasons-calendar-and-trait-registry.md](./issues/02-seasons-calendar-and-trait-registry.md)
3. [03-planetary-resources-jobs-and-crafting.md](./issues/03-planetary-resources-jobs-and-crafting.md)
4. [04-planetary-buildings-settlement-tier-and-tech.md](./issues/04-planetary-buildings-settlement-tier-and-tech.md)
5. [05-canonical-random-events-m1-1.md](./issues/05-canonical-random-events-m1-1.md)
6. [06-planetary-preact-ui-and-dev-mode.md](./issues/06-planetary-preact-ui-and-dev-mode.md)
7. [07-planetary-2d-diorama-and-architecture-doc.md](./issues/07-planetary-2d-diorama-and-architecture-doc.md)
