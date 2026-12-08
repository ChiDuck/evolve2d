import { describe, expect, it } from 'vitest';
import { SAVE_KEY } from '../src/config/constants.js';
import { state } from '../src/core/state.js';
import { applySaveString, buildSavePayload, clearSave, saveGame } from '../src/core/save.js';
import { civState, freshState, memoryStorage } from './helpers.js';

describe('save / load', () => {
    it('uses the original v1 key', () => {
        expect(SAVE_KEY).toBe('evolve_2d_save_v1');
    });

    it('round-trips state through storage', () => {
        const storage = memoryStorage();
        civState({ population: 7, plasmids: 12 });
        state.res.food = 123;
        saveGame(false, storage);
        freshState();
        expect(state.phase).toBe(1);
        const parsed = applySaveString(storage.getItem(SAVE_KEY));
        expect(parsed).not.toBeNull();
        expect(state).toMatchObject({ phase: 2, population: 7, plasmids: 12 });
        expect(state.res.food).toBe(123);
    });

    it('reads a payload in the original single-file format and fills missing keys', () => {
        const legacy = JSON.stringify({ state: { phase: 1, plasmids: 5, res: { rna: 10, dna: 2 } }, tiles: null });
        applySaveString(legacy);
        expect(state.plasmids).toBe(5);
        expect(state.res.rna).toBe(10);
        expect(state.jobs).toBeDefined(); // default from createFreshState
        expect(state.logs.length).toBeGreaterThan(0);
    });

    it('phase 1 payload stores no tiles', () => {
        freshState();
        expect(buildSavePayload().tiles).toBeNull();
    });

    it('rejects empty / invalid payloads', () => {
        expect(applySaveString(null)).toBeNull();
        expect(applySaveString('{}')).toBeNull();
        expect(() => applySaveString('not json')).toThrow();
    });

    it('clearSave removes the key', () => {
        const storage = memoryStorage({ [SAVE_KEY]: '{}' });
        clearSave(storage);
        expect(storage.getItem(SAVE_KEY)).toBeNull();
    });
});
