# 01 — Setup Preact and Clean M1 Scaffold

Status: ready-for-agent

## Goal

Prepare the Vite + Vitest + ESLint workspace for M1.0 by integrating Preact for `src/ui/` ([ADR-0003](../../../docs/adr/0003-preact-for-ui-layer.md)) and removing the legacy prototype test gate.

## Tasks

- Add `preact` and configure Vite JSX transform (`@preact/preset-vite` or Vite `esbuild` JSX config for `h`/`Fragment`).
- Update `eslint.config.js` to support JSX in `src/ui/`.
- Remove `tests/legacy-coverage.test.js` and legacy prototype unit tests that assert the 24×16 grid / raids model (keep `legacy/` directory untouched as historical archive).
- Establish clean module boundaries: `src/core/`, `src/data/`, `src/systems/`, `src/actions/`, `src/i18n/`, `src/ui/`, `src/world/`.

## Acceptance Criteria

- `npm run build`, `npm run lint`, and `npm test` all pass cleanly with a smoke Preact mount test.
- Zero imports from `preact` inside `src/systems/`, `src/data/`, or `src/world/`.

## Comments

- Implemented and verified (`npm run lint`, `npm test`, `npm run build` all pass).
