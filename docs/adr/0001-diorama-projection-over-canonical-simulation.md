# Diorama Projection Over Non-Spatial Canonical Simulation

Evolve 2D pairs a two-dimensional `<canvas>` scene with the progression, mechanics, and lore of `pmotschmann/Evolve`, a non-spatial incremental game spanning thirteen prestige resets from single-celled life to intergalactic and interdimensional eras. We decided that all simulation state, identifiers, formulas, and progression rules must mirror `pmotschmann/Evolve` 1:1 with zero spatial dependencies, while the 2D canvas operates strictly as a stage-aware Diorama that visualizes civilization state and forwards canonical manual-gathering clicks. Coupling building counts or combat to a 2D tile grid (as the initial prototype did with a 24×16 grid and incoming village raids) breaks canonical cost-creep scaling, three-nation foreign warfare, and transitions into orbital, interstellar, and dimensional stages.

## Consequences

- Simulation and data modules (`src/systems/`, `src/data/`) never read canvas coordinates, tile occupancy, or visual entity positions, and can be verified headlessly against `pmotschmann/Evolve` formulas in Node unit tests.
- Structure counts are bounded solely by storage caps, cost creep, and canonical limits rather than map tiles, and each stage (`Prehistoric`, `Planetary`, `Space`, `Interstellar`, `Hell`, `Andromeda`, `Eden`, `Tau Ceti`) swaps in its own 2D Diorama scene without changing simulation state schemas.
