import { createFreshState, replaceState, state } from '../src/core/state.js';

/** Reset the global state to a fresh game, optionally patched. */
export function freshState(patch = {}) {
    replaceState(Object.assign(createFreshState(), patch));
    return state;
}

/** Fresh Phase 2 state with sensible defaults. */
export function civState(patch = {}) {
    return freshState({ phase: 2, species: 'human', ...patch });
}

/** Deterministic RNG returning the given values in a loop. */
export function seq(...values) {
    let i = 0;
    return () => values[i++ % values.length];
}

/** In-memory localStorage stand-in. */
export function memoryStorage(initial = {}) {
    const data = { ...initial };
    return {
        data,
        getItem: k => (k in data ? data[k] : null),
        setItem: (k, v) => { data[k] = String(v); },
        removeItem: k => { delete data[k]; },
    };
}
