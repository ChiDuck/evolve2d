export const SCHEMA_VERSION = 2;
export const EVOLVE_REF_COMMIT = '3436358dcd03d9f9e071d51ea071e0a78c0322e4';

const PLANETARY_RESOURCES = [
    { id: 'Money', max: 1000 },
    { id: 'Knowledge', max: 100 },
    { id: 'Food', max: 250 },
    { id: 'Lumber', max: 200 },
    { id: 'Stone', max: 200 },
    { id: 'Furs', max: 100 },
    { id: 'Copper', max: 100 },
    { id: 'Iron', max: 100 },
    { id: 'Cement', max: 100 },
    { id: 'Coal', max: 50 },
    { id: 'Plywood', max: -1 },
    { id: 'Brick', max: -1 },
    { id: 'Wrought_Iron', max: -1 },
];

const PLANETARY_JOBS = [
    { id: 'unemployed', max: -1 },
    { id: 'hunter', max: -1 },
    { id: 'forager', max: -1 },
    { id: 'farmer', max: -1 },
    { id: 'lumberjack', max: -1 },
    { id: 'quarry_worker', max: -1 },
    { id: 'miner', max: 0 },
    { id: 'coal_miner', max: 0 },
    { id: 'cement_worker', max: 0 },
    { id: 'entertainer', max: 0 },
    { id: 'professor', max: 0 },
    { id: 'scientist', max: 0 },
    { id: 'banker', max: 0 },
];

export function isPlanetary(targetState) {
    return Boolean(targetState?.race?.species && targetState.race.species !== 'protoplasm');
}

/**
 * Idempotently initializes Planetary state sections (resource, city, civic, events)
 * without wiping existing counts or progress.
 */
export function initPlanetaryState(targetState) {
    if (!targetState || typeof targetState !== 'object') return targetState;

    const race = targetState.race || {};
    targetState.resource = targetState.resource || {};

    if (targetState.resource.RNA) {
        targetState.resource.RNA.display = false;
        targetState.resource.RNA.diff = 0;
    }
    if (targetState.resource.DNA) {
        targetState.resource.DNA.display = false;
        targetState.resource.DNA.diff = 0;
    }

    const species = race.species;
    if (species && species !== 'protoplasm') {
        targetState.resource[species] = {
            name: species,
            display: true,
            amount: 0,
            max: 0,
            diff: 0,
            ...(targetState.resource[species] || {}),
        };
    }

    const usesStone = Boolean(race.kindling_kindred);
    for (const { id, max } of PLANETARY_RESOURCES) {
        let defaultDisplay = false;
        if (id === 'Lumber') defaultDisplay = !usesStone;
        else if (id === 'Stone') defaultDisplay = usesStone;

        targetState.resource[id] = {
            name: id,
            display: defaultDisplay,
            amount: 0,
            max,
            diff: 0,
            ...(targetState.resource[id] || {}),
        };
    }

    targetState.city = targetState.city || {};
    targetState.city.calendar = {
        day: 0,
        year: 0,
        season: 0,
        weather: 2,
        temp: 1,
        wind: 0,
        moon: 0,
        orbit: 365,
        ...(targetState.city.calendar || {}),
    };
    targetState.city.morale = {
        current: 100,
        cap: 125,
        weather: 0,
        unemployed: 0,
        entertainment: 0,
        stress: 0,
        traits: 0,
        ...(targetState.city.morale || {}),
    };
    targetState.city.foundry = {
        count: 0,
        Plywood: 0,
        Brick: 0,
        Wrought_Iron: 0,
        ...(targetState.city.foundry || {}),
    };

    const existingCivic = targetState.civic || {};
    const existingCraftsman = existingCivic.craftsman || {};
    const defaultJob = race.carnivore ? 'hunter' : 'unemployed';

    targetState.civic = {
        ...existingCivic,
        d_job: existingCivic.d_job || defaultJob,
        free: typeof existingCivic.free === 'number' ? existingCivic.free : 0,
        craftsman: {
            workers: 0,
            max: 0,
            display: false,
            ...existingCraftsman,
            assigned: {
                Plywood: 0,
                Brick: 0,
                Wrought_Iron: 0,
                ...(existingCraftsman.assigned || {}),
            },
        },
    };

    for (const { id, max } of PLANETARY_JOBS) {
        targetState.civic[id] = {
            workers: 0,
            max,
            display: false,
            ...(existingCivic[id] || {}),
        };
    }

    targetState.events = {
        timer: 40,
        lastId: null,
        activeCue: null,
        history: [],
        ...(targetState.events || {}),
    };

    return targetState;
}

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
