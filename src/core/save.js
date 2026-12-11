import LZString from 'lz-string';
import {
    EVOLVE_REF_COMMIT,
    SCHEMA_VERSION,
    createFreshState,
    initPlanetaryState,
    isPlanetary,
} from './state.js';

export const SAVE_KEY = 'evolve2d_canonical_v1';

function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function migrateSave(parsed) {
    if (!isPlainObject(parsed)) {
        throw new Error('Invalid save payload: expected object');
    }
    if (!isPlainObject(parsed.resource) || !isPlainObject(parsed.race) || !isPlainObject(parsed.stats)) {
        throw new Error('Invalid save payload: missing canonical sections');
    }

    const base = createFreshState(typeof parsed.stats.start === 'number' ? parsed.stats.start : Date.now());
    const mergedResources = {
        ...parsed.resource,
        RNA: { ...base.resource.RNA, ...(isPlainObject(parsed.resource.RNA) ? parsed.resource.RNA : {}) },
        DNA: { ...base.resource.DNA, ...(isPlainObject(parsed.resource.DNA) ? parsed.resource.DNA : {}) },
    };

    const merged = {
        ...base,
        ...parsed,
        schemaVersion: SCHEMA_VERSION,
        evolveRefCommit: parsed.evolveRefCommit || EVOLVE_REF_COMMIT,
        settings: { ...base.settings, ...(isPlainObject(parsed.settings) ? parsed.settings : {}) },
        resource: mergedResources,
        evolution: isPlainObject(parsed.evolution) ? { ...parsed.evolution } : {},
        tech: isPlainObject(parsed.tech) ? { ...parsed.tech } : {},
        race: { ...base.race, ...parsed.race },
        city: {
            ...base.city,
            ...(isPlainObject(parsed.city) ? parsed.city : {}),
            calendar: {
                ...base.city.calendar,
                ...(isPlainObject(parsed.city?.calendar) ? parsed.city.calendar : {}),
            },
        },
        stats: {
            ...base.stats,
            ...parsed.stats,
            achieve: isPlainObject(parsed.stats.achieve) ? { ...parsed.stats.achieve } : {},
        },
        log: Array.isArray(parsed.log) ? parsed.log.slice(0, 60) : [],
    };

    if (isPlanetary(merged)) {
        initPlanetaryState(merged);
    }

    return merged;
}

export function exportSaveString(targetState) {
    const json = JSON.stringify(targetState);
    return LZString.compressToBase64(json);
}

export function importSaveString(encoded) {
    if (typeof encoded !== 'string' || !encoded.trim()) {
        throw new Error('Empty save string');
    }
    const raw = LZString.decompressFromBase64(encoded.trim());
    if (!raw) {
        throw new Error('Failed to decompress save string');
    }
    const parsed = JSON.parse(raw);
    return migrateSave(parsed);
}

export function saveToStorage(targetState, storage = globalThis.localStorage) {
    if (!storage) return false;
    const compressed = LZString.compressToUTF16(JSON.stringify(targetState));
    storage.setItem(SAVE_KEY, compressed);
    return true;
}

export function loadFromStorage(storage = globalThis.localStorage) {
    if (!storage) return null;
    const compressed = storage.getItem(SAVE_KEY);
    if (!compressed) return null;
    try {
        const raw = LZString.decompressFromUTF16(compressed);
        if (!raw) return null;
        return migrateSave(JSON.parse(raw));
    } catch {
        return null;
    }
}
