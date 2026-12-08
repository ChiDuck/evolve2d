# Spec: M1.0 — Engine Foundation & Prehistoric

- **Milestone**: M1 (Slice 0 of 4: `M1.0` → `M1.3`)
- **Upstream Reference**: `pmotschmann/Evolve` pinned at commit `3436358dcd03d9f9e071d51ea071e0a78c0322e4` (`v1.4.1`, local gitignored mirror `.ref/evolve/`)
- **Governing ADRs**:
  - [ADR-0001](../../docs/adr/0001-diorama-projection-over-canonical-simulation.md) — Diorama projection over non-spatial canonical simulation
  - [ADR-0002](../../docs/adr/0002-heartbeat-worker-with-main-thread-simulation.md) — Heartbeat Web Worker with main-thread simulation engine
  - [ADR-0003](../../docs/adr/0003-preact-for-ui-layer.md) — Preact for the UI layer
- **Domain Vocabulary**: [GLOSSARY.md](../../GLOSSARY.md)

## Goal

Replace the prototype simulation core with a clean, canonical `pmotschmann/Evolve` engine foundation and deliver a complete, end-to-end playable **Prehistoric** stage (from primordial RNA/DNA gathering through **Genus** branching and **Sentience**), paired with a 3-mode 2D **Prehistoric** **Diorama**, `VI` ↔ `EN` localization, and Vitest parity tests.

## In Scope

1. **Tooling & Clean Core Scaffold**:
   - Add Preact for `src/ui/` (keeping `src/systems/`, `src/data/`, and `src/world/` pure JS).
   - Drop legacy prototype save compatibility (`evolve_2d_save_v1`) and remove `tests/legacy-coverage.test.js` (keep `legacy/` as read-only historical archive).
2. **Engine Foundation**:
   - Drift-free Heartbeat Web Worker matching `.ref/evolve/evolve/evolve.js` (`lowDriftTimer` with 80-sample jitter window; `fastLoop = 250ms`, `midLoop = 1s`, `longLoop = 5s` = 1 day).
   - `Pause`, offline time banking, and 2× **Accelerated Time** (`125ms` fastLoop while time bank > 0).
   - Evolve-aligned canonical `state` schema (`schemaVersion`, `evolveRefCommit`, `settings`, `resource`, `evolution`, `race`, `stats`) with `localStorage` persistence + Export/Import encoded string.
   - `VI` ↔ `EN` i18n (`loc(key, vars)` supporting `%0`, `%1`...) using milestone-scoped `EN` keys extracted 1:1 from `.ref/evolve/strings/strings.json` + 100%-tested `VI` overlay aligned with [GLOSSARY.md](../../GLOSSARY.md).
3. **Canonical Prehistoric Stage (`Grassland` Biome, `Standard` Universe)**:
   - Exact IDs, costs, caps, production rates, and `reqs` from `.ref/evolve/src/actions.js` (`evolution` block, lines 22–928) and `.ref/evolve/src/races.js`.
   - Manual **Gather RNA** and **Form DNA** actions, cellular upgrades (`membrane`, `organelles`, `nucleus`, `eukaryotic_cell`, `mitochondria`, `sexual_reproduction`, `phagocytosis`, `chloroplasts`, `chitin`, `multicellular`, `spores`, `poikilohydric`, `bilateral_symmetry`, etc.), first-run reachable **Genus** branches, and **Sentience** transition assigning a canonical **Species** with its inherited **Genus** and **Species** **Traits**.
   - Clean handoff state/screen upon **Sentience** ready for `M1.1 (Planetary Core)`.
4. **2D Prehistoric Diorama**:
   - Stage-aware `<canvas>` scene visualizing organism evolution progress (cellular structures and emerging **Genus** characteristics).
   - Direct canvas clicks trigger canonical **Gather RNA** / **Form DNA** commands 1:1 (zero bonus yield or cooldown deviation).
   - Supports 3 layout modes: `Split View`, `Compact Strip`, `Expanded 2D`.
5. **Verification & Docs**:
   - Vitest parity tests verifying formulas, `reqs`, `Genus` → `Species` resolution, save round-trip, and 100% `VI` key coverage.
   - Rewrite [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md) to document the new M1.0 architecture.

## Out of Scope (Deferred to M1.1–M1.3)

- **Planetary** buildings, jobs, crafting, tech tree, weather/seasons (`M1.1`).
- **Foreign Powers**, taxes, morale, trade, industry (`M1.2`).
- **ARPA**, **CRISPR**, **Mutual Assured Destruction**, **Challenge Genes**, **Fanaticism**, **Achievements** / **Mastery**, and direct unlocked **Species** selection (`M1.3`).
- Biome-locked / Universe-locked **Genera** (`Aquatic`, `Fey`, `Heat`, `Polar`, `Sand`, `Demonic`, `Angelic`, `Eldritch`) beyond data structure readiness (`M2`–`M3`).

## Implementation Issues

1. [01-setup-preact-and-clean-m1-scaffold.md](./issues/01-setup-preact-and-clean-m1-scaffold.md)
2. [02-heartbeat-worker-and-clock-engine.md](./issues/02-heartbeat-worker-and-clock-engine.md)
3. [03-canonical-state-save-and-i18n.md](./issues/03-canonical-state-save-and-i18n.md)
4. [04-prehistoric-data-and-simulation-engine.md](./issues/04-prehistoric-data-and-simulation-engine.md)
5. [05-preact-ui-shell-and-prehistoric-panel.md](./issues/05-preact-ui-shell-and-prehistoric-panel.md)
6. [06-prehistoric-2d-diorama-and-architecture-doc.md](./issues/06-prehistoric-2d-diorama-and-architecture-doc.md)
