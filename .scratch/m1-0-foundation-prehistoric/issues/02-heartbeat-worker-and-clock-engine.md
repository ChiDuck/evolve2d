# 02 — Heartbeat Web Worker and Clock Engine

Status: ready-for-agent

## Goal

Implement the drift-free Heartbeat Web Worker and main-thread 3-cadence clock scheduler per [ADR-0002](../../../docs/adr/0002-heartbeat-worker-with-main-thread-simulation.md), mirroring `.ref/evolve/evolve/evolve.js` and `.ref/evolve/src/main.js`.

## Tasks

- Create `src/core/heartbeat.worker.js` implementing the 80-sample jitter-compensated `lowDriftTimer` (`start`, `clear`, `{ loop: 'main', periods }`).
- Create `src/core/clock.js` managing:
  - `fastLoop` (`250ms` normal, `125ms` during **Accelerated Time**),
  - `midLoop` (every 4 fast ticks = `1s`),
  - `longLoop` (every 20 fast ticks = `5s` = 1 in-game day).
- Implement `Pause` state, real-time offline/paused time banking, and 2× **Accelerated Time** consumption.
- Provide a deterministic headless tick runner for Node/Vitest (no browser Worker required in tests).

## Acceptance Criteria

- Unit tests verify exact `fast`/`mid`/`long` firing ratios, `Pause` halting simulation while banking time, and **Accelerated Time** halving period until the bank reaches 0.
- Background tab throttling cannot stall simulation progression in browser.

## Comments

- Implemented and verified (`npm run lint`, `npm test`, `npm run build` all pass).
