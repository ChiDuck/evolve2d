# 04 — Prehistoric Data and Simulation Engine (1:1 Parity)

Status: ready-for-agent

## Goal

Port the canonical **Prehistoric** (`evolution`) stage from `.ref/evolve/src/actions.js` (lines 22–928) and `.ref/evolve/src/races.js` for the starting `Grassland` **Biome** and `Standard` **Universe**, verified headlessly in Vitest.

## Tasks

- Extract static definitions into `src/data/prehistoric.js` and `src/data/species.js`:
  - Canonical RNA/DNA resources, caps, and passive/manual yields.
  - Complete first-run reachable **Prehistoric** evolution tree (`rna`, `dna`, `membrane`, `organelles`, `nucleus`, `eukaryotic_cell`, `mitochondria`, `sexual_reproduction`, `phagocytosis`, `chloroplasts`, `chitin`, `multicellular`, `spores`, `poikilohydric`, `bilateral_symmetry`, `bryophyte`, `athropods`, `mammals`, `humanoid`, `gigantism`, `dwarfism`, `animalism`, `carnivore`, `herbivore`, `omnivore`, `eggshell`, `endothermic`, `ectothermic`, `sentience`, plus `exterminate` guard).
  - Canonical `Grassland` / `Standard` **Genera**, **Species**, and **Traits** definitions.
- Implement pure simulation logic in `src/systems/prehistoric.js` and command handlers in `src/actions/prehistoric.js`:
  - Manual **Gather RNA** and **Form DNA**, upgrade purchases with exact cost creep, mutually exclusive branches, and **Sentience** transition selecting a canonical **Species** within the evolved **Genus** and attaching its **Traits**.
- Write Vitest parity tests comparing cost scaling, caps, rates, `reqs`, and **Genus** → **Species** mapping directly against `.ref/evolve/`.

## Acceptance Criteria

- All parity tests pass in Node with zero DOM/canvas imports in `src/systems/` or `src/data/`.
- A simulated headless run can progress from 0 RNA through every first-run **Genus** branch to **Sentience** and produce a valid **Planetary** handoff state.

## Comments

- Implemented and verified (`npm run lint`, `npm test`, `npm run build` all pass).
