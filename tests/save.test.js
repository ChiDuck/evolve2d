import { describe, it, expect } from 'vitest';
import { createFreshState, EVOLVE_REF_COMMIT, SCHEMA_VERSION } from '../src/core/state.js';
import {
    SAVE_KEY,
    exportSaveString,
    importSaveString,
    loadFromStorage,
    saveToStorage,
} from '../src/core/save.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

describe('Canonical Save Schema (Issue 03)', () => {
    it('round-trips via localStorage and preserves canonical fields', () => {
        const storage = createMemoryStorage();
        const s = createFreshState(1_700_000_000_000);
        s.resource.RNA.amount = 42;
        s.resource.DNA.display = true;
        s.resource.DNA.amount = 15;
        s.evolution.membrane = { count: 3 };
        s.settings.lang = 'en';

        expect(saveToStorage(s, storage)).toBe(true);
        expect(storage.getItem(SAVE_KEY)).toBeTruthy();

        const loaded = loadFromStorage(storage);
        expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
        expect(loaded.evolveRefCommit).toBe(EVOLVE_REF_COMMIT);
        expect(loaded.resource.RNA.amount).toBe(42);
        expect(loaded.resource.DNA.amount).toBe(15);
        expect(loaded.evolution.membrane.count).toBe(3);
        expect(loaded.settings.lang).toBe('en');
    });

    it('round-trips via Base64 export/import and rejects malformed strings', () => {
        const s = createFreshState(1_700_000_000_000);
        s.tech.evo = 3;
        const encoded = exportSaveString(s);
        const imported = importSaveString(encoded);
        expect(imported.tech.evo).toBe(3);

        expect(() => importSaveString('')).toThrow();
        expect(() => importSaveString('not-valid-compressed-save!!!')).toThrow();
    });

    it('returns null gracefully on corrupted localStorage data', () => {
        const storage = createMemoryStorage();
        storage.setItem(SAVE_KEY, 'corrupted-garbage');
        expect(loadFromStorage(storage)).toBeNull();
    });
});
