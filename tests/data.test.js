import { describe, expect, it } from 'vitest';
import { createFreshState } from '../src/core/state.js';
import {
    BUILDINGS_DEF, CRAFT_RECIPES, EVOLUTION_UPGRADES, JOBS_DEF, RESEARCH_DEF, RESOURCES_META, SPECIES_LIST, WEATHERS,
} from '../src/data/index.js';

const ids = list => list.map(x => x.id);
const unique = list => new Set(list).size === list.length;

describe('game data integrity', () => {
    it('ids are unique', () => {
        for (const list of [BUILDINGS_DEF, RESEARCH_DEF, JOBS_DEF, CRAFT_RECIPES, EVOLUTION_UPGRADES, WEATHERS]) {
            expect(unique(ids(list))).toBe(true);
        }
    });

    it('every cost references a known resource', () => {
        const known = new Set(Object.keys(RESOURCES_META));
        const costs = [
            ...BUILDINGS_DEF.map(b => b.baseCost),
            ...RESEARCH_DEF.map(r => r.cost),
            ...CRAFT_RECIPES.map(r => r.cost),
            ...EVOLUTION_UPGRADES.map(e => e.cost(0)),
        ];
        for (const c of costs) for (const k of Object.keys(c)) expect(known, k).toContain(k);
    });

    it('every resource exists in the fresh state', () => {
        const s = createFreshState();
        for (const k of Object.keys(RESOURCES_META)) expect(s.res).toHaveProperty(k);
    });

    it('every job exists in the fresh state', () => {
        const s = createFreshState();
        for (const j of JOBS_DEF) expect(s.jobs).toHaveProperty(j.id);
    });

    it('unlock / requirement predicates run on a fresh state', () => {
        const s = createFreshState();
        for (const b of BUILDINGS_DEF) expect(() => b.unlock(s)).not.toThrow();
        for (const r of RESEARCH_DEF) expect(() => r.req(s)).not.toThrow();
        for (const j of JOBS_DEF) expect(() => j.unlock(s)).not.toThrow();
        for (const e of EVOLUTION_UPGRADES) expect(() => e.requires(s)).not.toThrow();
    });

    it('species have a bonus object', () => {
        for (const sp of Object.values(SPECIES_LIST)) expect(typeof sp.bonus).toBe('object');
    });
});
