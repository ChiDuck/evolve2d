# Preact for the UI Layer

We use Preact for `src/ui/` while keeping the 2D Diorama `<canvas>` renderer (`src/world/`) in plain JavaScript. The initial prototype used vanilla JS template strings (`innerHTML` replacement), which flickers tooltips and drops scroll/input focus at 4Hz updates as M1–M6 panels grow dense with live rates, modals, and live `VI`/`EN` switching; upstream `pmotschmann/Evolve` uses Vue, which is heavier than needed when our simulation engine and state live outside the UI framework in pure `src/systems/`.

## Consequences

- `src/ui/` renders declarative Preact components over Tailwind CSS v4 without framework coupling in `src/systems/`, `src/data/`, or `src/world/`.
- Build tooling stays lightweight (Vite + Preact JSX transform) with minimal bundle overhead (~3KB runtime).
