// Minimal pub/sub bus used to decouple game logic from the DOM UI.
//
// Events in use:
//   'ui:renderAll'  – re-render HUD, action bar and active tab now
//   'log:added'     – a log entry was added (log tab refreshes)
const listeners = new Map();

export function on(evt, fn) {
    if (!listeners.has(evt)) listeners.set(evt, new Set());
    listeners.get(evt).add(fn);
    return () => listeners.get(evt).delete(fn);
}

export function emit(evt, payload) {
    const set = listeners.get(evt);
    if (set) for (const fn of set) fn(payload);
}

/** Remove every listener (used by tests). */
export function clearListeners() {
    listeners.clear();
}
