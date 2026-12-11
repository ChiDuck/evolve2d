import { describe, it, expect } from 'vitest';
import {
    createFreshState,
    EVOLVE_REF_COMMIT,
    initPlanetaryState,
    isPlanetary,
    SCHEMA_VERSION,
} from '../src/core/state.js';
import {
    SAVE_KEY,
    exportSaveString,
    importSaveString,
    loadFromStorage,
    migrateSave,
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

    it('exposes SCHEMA_VERSION = 2, isPlanetary(), and idempotent initPlanetaryState()', () => {
        expect(SCHEMA_VERSION).toBe(2);

        const pre = createFreshState(1_700_000_000_000);
        expect(isPlanetary(pre)).toBe(false);
        expect(isPlanetary(null)).toBe(false);

        pre.race.species = 'human';
        pre.race.genus = 'humanoid';
        expect(isPlanetary(pre)).toBe(true);

        initPlanetaryState(pre);

        expect(pre.resource.RNA.display).toBe(false);
        expect(pre.resource.RNA.diff).toBe(0);
        expect(pre.resource.DNA.display).toBe(false);
        expect(pre.resource.DNA.diff).toBe(0);

        expect(pre.resource.human).toEqual({
            name: 'human',
            display: true,
            amount: 0,
            max: 0,
            diff: 0,
        });
        expect(pre.resource.Money.max).toBe(1000);
        expect(pre.resource.Knowledge.max).toBe(100);
        expect(pre.resource.Food.max).toBe(250);
        expect(pre.resource.Lumber.max).toBe(200);
        expect(pre.resource.Lumber.display).toBe(true);
        expect(pre.resource.Stone.max).toBe(200);
        expect(pre.resource.Stone.display).toBe(false);
        expect(pre.resource.Furs.max).toBe(100);
        expect(pre.resource.Copper.max).toBe(100);
        expect(pre.resource.Iron.max).toBe(100);
        expect(pre.resource.Cement.max).toBe(100);
        expect(pre.resource.Coal.max).toBe(50);
        expect(pre.resource.Plywood.max).toBe(-1);
        expect(pre.resource.Brick.max).toBe(-1);
        expect(pre.resource.Wrought_Iron.max).toBe(-1);

        expect(pre.city.calendar).toEqual({
            day: 0,
            year: 0,
            season: 0,
            weather: 2,
            temp: 1,
            wind: 0,
            moon: 0,
            orbit: 365,
        });
        expect(pre.city.morale).toEqual({
            current: 100,
            cap: 125,
            weather: 0,
            unemployed: 0,
            entertainment: 0,
            stress: 0,
            traits: 0,
        });
        expect(pre.city.foundry).toEqual({
            count: 0,
            Plywood: 0,
            Brick: 0,
            Wrought_Iron: 0,
        });

        expect(pre.civic.d_job).toBe('unemployed');
        expect(pre.civic.free).toBe(0);
        expect(pre.civic.craftsman).toEqual({
            workers: 0,
            max: 0,
            display: false,
            assigned: { Plywood: 0, Brick: 0, Wrought_Iron: 0 },
        });
        const expectedJobs = [
            'unemployed',
            'hunter',
            'forager',
            'farmer',
            'lumberjack',
            'quarry_worker',
            'miner',
            'coal_miner',
            'cement_worker',
            'entertainer',
            'professor',
            'scientist',
            'banker',
        ];
        for (const jobId of expectedJobs) {
            expect(pre.civic[jobId]).toBeDefined();
            expect(pre.civic[jobId].workers).toBe(0);
        }

        expect(pre.events).toEqual({
            timer: 40,
            lastId: null,
            activeCue: null,
            history: [],
        });

        // Idempotency: existing counts/values are preserved on second call
        pre.resource.Food.amount = 77;
        pre.resource.Food.display = true;
        pre.civic.farmer.workers = 3;
        pre.events.timer = 12;
        initPlanetaryState(pre);
        expect(pre.resource.Food.amount).toBe(77);
        expect(pre.resource.Food.display).toBe(true);
        expect(pre.civic.farmer.workers).toBe(3);
        expect(pre.events.timer).toBe(12);

        // Kindling Kindred + Carnivore species check
        const kk = createFreshState(1_700_000_000_000);
        kk.race.species = 'entish';
        kk.race.kindling_kindred = 1;
        kk.race.carnivore = 1;
        initPlanetaryState(kk);
        expect(kk.resource.Lumber.display).toBe(false);
        expect(kk.resource.Stone.display).toBe(true);
        expect(kk.civic.d_job).toBe('hunter');
    });

    it('migrates v1 pre-sentience and post-sentience saves cleanly to v2 without data loss', () => {
        const v1Pre = {
            schemaVersion: 1,
            settings: { lang: 'en', pause: true, at: 120 },
            resource: {
                RNA: { name: 'RNA', display: true, amount: 55, max: 120, diff: 2 },
                DNA: { name: 'DNA', display: true, amount: 18, max: 110, diff: 1 },
            },
            evolution: { membrane: { count: 2 }, organelles: { count: 1 } },
            tech: { evo: 3 },
            race: { species: 'protoplasm', genus: null, universe: 'standard', seed: 42 },
            city: { biome: 'grassland', ptrait: [], calendar: { day: 14, year: 0, season: 0 } },
            stats: { start: 1_700_000_000_000, current: 1_700_000_010_000, days: 14, tdays: 14, plasmid: 0, achieve: {} },
            log: [{ id: '1', key: 'ui_log_start', vars: [], type: 'info', ts: 1 }],
        };

        const migratedPre = migrateSave(v1Pre);
        expect(migratedPre.schemaVersion).toBe(2);
        expect(migratedPre.settings.pause).toBe(true);
        expect(migratedPre.settings.at).toBe(120);
        expect(migratedPre.resource.RNA.amount).toBe(55);
        expect(migratedPre.resource.RNA.display).toBe(true);
        expect(migratedPre.evolution.membrane.count).toBe(2);
        expect(migratedPre.tech.evo).toBe(3);
        expect(migratedPre.city.calendar.day).toBe(14);
        expect(migratedPre.civic).toBeUndefined();
        expect(migratedPre.events).toBeUndefined();

        const v1Post = {
            ...v1Pre,
            race: { species: 'human', genus: 'humanoid', universe: 'standard', seed: 42, adaptable: 1, creative: 1 },
            tech: { evo: 8 },
        };
        const migratedPost = migrateSave(v1Post);
        expect(migratedPost.schemaVersion).toBe(2);
        expect(migratedPost.race.adaptable).toBe(1);
        expect(migratedPost.resource.RNA.display).toBe(false);
        expect(migratedPost.resource.DNA.display).toBe(false);
        expect(migratedPost.resource.human.display).toBe(true);
        expect(migratedPost.resource.Lumber.display).toBe(true);
        expect(migratedPost.city.calendar.day).toBe(14);
        expect(migratedPost.city.calendar.orbit).toBe(365);
        expect(migratedPost.city.morale.current).toBe(100);
        expect(migratedPost.civic.d_job).toBe('unemployed');
        expect(migratedPost.events.timer).toBe(40);

        // v2 round-trip preserves existing planetary progress
        migratedPost.resource.Food.amount = 123;
        migratedPost.resource.Food.display = true;
        migratedPost.civic.farmer.workers = 4;
        migratedPost.events.timer = 15;
        const reMigrated = migrateSave(JSON.parse(JSON.stringify(migratedPost)));
        expect(reMigrated.resource.Food.amount).toBe(123);
        expect(reMigrated.resource.Food.display).toBe(true);
        expect(reMigrated.civic.farmer.workers).toBe(4);
        expect(reMigrated.events.timer).toBe(15);
    });
});
