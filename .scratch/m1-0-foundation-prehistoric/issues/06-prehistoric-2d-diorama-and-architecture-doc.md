# 06 — Prehistoric 2D Diorama and Architecture Docs

Status: ready-for-agent

## Goal

Build the interactive 2D **Prehistoric** **Diorama** (`src/world/prehistoric/`) per [ADR-0001](../../../docs/adr/0001-diorama-projection-over-canonical-simulation.md) and rewrite [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) to reflect the new M1.0 architecture.

## Tasks

- Implement `src/world/prehistoric/` rendering on `<canvas>` at 60fps via `requestAnimationFrame`:
  - Visualize organism evolution live from canonical `state.evolution` (membrane thickness, organelles, nucleus, mitochondria, multicellular cluster, emerging **Genus** visual cues).
  - Forward clicks on floating RNA/DNA/cell targets 1:1 to canonical `Gather RNA` / `Form DNA` commands (strictly zero yield or cooldown deviation; visual particles & optional Tone.js SFX only).
  - Support responsive resizing across `Split View`, `Compact Strip`, and `Expanded 2D` modes.
- Rewrite [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) replacing the legacy prototype description with the finalized M1.0 architecture (Heartbeat Worker, pure `src/systems/`, Preact `src/ui/`, 2D **Diorama** `src/world/`, i18n, and save schema).

## Acceptance Criteria

- Clicking on the **Diorama** produces identical state transitions to clicking the UI buttons (verified by tests/command routing).
- `docs/ARCHITECTURE.md` accurately matches the implemented M1.0 module graph and has zero contradictions with `GLOSSARY.md` or ADRs 0001–0003.

## Comments

- Implemented and verified (`npm run lint`, `npm test`, `npm run build` all pass).
