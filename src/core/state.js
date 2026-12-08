export const SCHEMA_VERSION = 1;
export const EVOLVE_REF_COMMIT = '3436358dcd03d9f9e071d51ea071e0a78c0322e4';

export function createFreshState(now = Date.now()) {
    return {
        schemaVersion: SCHEMA_VERSION,
        evolveRefCommit: EVOLVE_REF_COMMIT,
        settings: {
            lang: 'vi',
            dioramaMode: 'split', // 'split' | 'strip' | 'expanded'
            pause: false,
            at: 0,
            atEnabled: true,
            sound: true,
        },
        resource: {
            RNA: { name: 'RNA', display: true, amount: 0, max: 100, diff: 0 },
            DNA: { name: 'DNA', display: false, amount: 0, max: 100, diff: 0 },
        },
        evolution: {},
        tech: {},
        race: {
            species: 'protoplasm',
            genus: null,
            universe: 'standard',
            seed: Math.floor(now % 2147483647) || 1,
        },
        city: {
            biome: 'grassland',
            ptrait: [],
            calendar: {
                day: 0,
                year: 0,
                season: 0,
            },
        },
        stats: {
            start: now,
            current: now,
            days: 0,
            tdays: 0,
            plasmid: 0,
            achieve: {},
        },
        log: [],
    };
}

export const state = createFreshState();

const listeners = new Set();

export function subscribeState(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function notifyState() {
    for (const listener of listeners) {
        listener(state);
    }
}

export function replaceState(next) {
    for (const key of Object.keys(state)) {
        delete state[key];
    }
    Object.assign(state, next);
    notifyState();
    return state;
}

export function appendLog(targetState, key, vars = [], type = 'info', ts = Date.now()) {
    targetState.log.unshift({
        id: `${ts}-${targetState.log.length}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        vars,
        type,
        ts,
    });
    if (targetState.log.length > 60) {
        targetState.log.length = 60;
    }
}
