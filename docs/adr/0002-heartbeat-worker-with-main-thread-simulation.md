# Heartbeat Web Worker With Main-Thread Simulation Engine

We run a dedicated Web Worker solely as a drift-free heartbeat timer (`fastLoop = 250ms`, `midLoop = 1s`, `longLoop = 5s`, plus real-time delta tracking for `Accelerated Time`) while keeping authoritative simulation state and pure `src/systems/` logic on the main thread behind an explicit command API. Moving all simulation state into the Worker was rejected because structured-cloning large nested game state four times per second adds overhead and introduces optimistic-UI desync on rapid manual-gathering clicks in the 2D Diorama.

## Consequences

- Background browser tabs cannot throttle the simulation clock, matching `pmotschmann/Evolve` timing while keeping `requestAnimationFrame` strictly for 60fps Diorama rendering.
- `src/systems/` remains pure JavaScript with zero browser/Worker dependencies, so Vitest parity tests drive ticks headlessly in Node.
- UI (`src/ui/`) and Diorama (`src/world/`) read state synchronously and mutate it only through `src/actions/` commands, never directly.
