# 05 — Preact UI Shell and Prehistoric Panel

Status: ready-for-agent

## Goal

Build the Preact + Tailwind v4 UI shell for M1.0 with live 4Hz updates, `VI` ↔ `EN` live switching, and the complete **Prehistoric** gameplay panel.

## Tasks

- Build Top Bar: simulation clock, `Pause` toggle, **Accelerated Time** bank display & 2× toggle, `VI` ↔ `EN` language switch, **Diorama** layout switcher (`Split View` / `Compact Strip` / `Expanded 2D`), and Save/Export/Import modal.
- Build Resource Sidebar: RNA & DNA amounts, caps, and per-second rates with smooth updates (no tooltip flicker or focus loss).
- Build **Prehistoric** Evolution Panel: manual **Gather RNA** / **Form DNA** buttons, dynamically unlocked evolution upgrades with canonical cost tooltips and affordability states, message log, and **Sentience** result/handoff screen displaying the emerged **Genus**, **Species**, and **Traits** (ready for `M1.1`).

## Acceptance Criteria

- Switching `VI` ↔ `EN` updates all visible UI text immediately without page reload or losing state.
- Full **Prehistoric** progression through **Sentience** is playable via UI alone in all 3 layout modes.

## Comments

- Implemented and verified (`npm run lint`, `npm test`, `npm run build` all pass).
