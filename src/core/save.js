// Persistence: localStorage save/load. Payload format (v1, unchanged from the
// original single-file game): { state, tiles } where tiles is the Phase 2 map.
import { MAP_ROWS, SAVE_KEY } from '../config/constants.js';
import { createFreshState, replaceState, state } from './state.js';
import { recalculateEconomy } from '../systems/economy.js';
import { showToast } from '../ui/toast.js';
import { civWorld, generateCivMap, initWeatherDrops, syncCivCitizens } from '../world/civ/civWorld.js';
import { initMicroWorld } from '../world/micro/microWorld.js';

const defaultStorage = () => globalThis.localStorage;

/** Serialize the current game into the save payload object. */
export function buildSavePayload() {
    return {
        state,
        tiles: state.phase === 2 ? civWorld.tiles : null
    };
}

/**
 * Upgrade older payloads to the current format. Currently identity (v1).
 * Add steps here when the save format changes.
 */
export function migrateSave(parsed) {
    return parsed;
}

/**
 * Parse a raw save string and apply it to `state`. Does not touch the world.
 * @returns {object|null} the migrated payload, or null if invalid
 */
export function applySaveString(raw) {
    if (!raw) return null;
    const parsed = migrateSave(JSON.parse(raw));
    if (!parsed || !parsed.state) return null;
    replaceState(Object.assign(createFreshState(), parsed.state));
    return parsed;
}

export function saveGame(notify = true, storage = defaultStorage()) {
    try {
        storage.setItem(SAVE_KEY, JSON.stringify(buildSavePayload()));
        if (notify) showToast('💾 Đã lưu tiến trình game!', '#8ec07c');
    } catch (e) {
        console.warn('Save failed:', e);
    }
}

export function loadGame(storage = defaultStorage()) {
    try {
        const parsed = applySaveString(storage.getItem(SAVE_KEY));
        if (!parsed) return false;
        if (state.phase === 2) {
            if (parsed.tiles && parsed.tiles.length === MAP_ROWS) {
                civWorld.tiles = parsed.tiles;
            } else {
                generateCivMap();
            }
            syncCivCitizens();
            initWeatherDrops();
        } else {
            initMicroWorld();
        }
        recalculateEconomy();
        return true;
    } catch (e) {
        console.warn('Load failed:', e);
        return false;
    }
}

export function clearSave(storage = defaultStorage()) {
    storage.removeItem(SAVE_KEY);
}
