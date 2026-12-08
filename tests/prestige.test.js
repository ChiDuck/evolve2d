import { describe, expect, it } from 'vitest';
import { createFreshState, state } from '../src/core/state.js';
import { calculateMadPlasmids } from '../src/systems/prestige.js';
import { civState } from './helpers.js';

describe('M.A.D. prestige', () => {
    it('awards at least 15 plasmids', () => {
        civState();
        expect(calculateMadPlasmids()).toBe(15);
    });

    it('scales with population, buildings and techs', () => {
        civState({ population: 20, buildings: { farm: 5, shed: 5 }, tech: { a: true, b: true } });
        expect(calculateMadPlasmids()).toBe(Math.floor(20 * 1.8 + 10 * 1.2 + 2 * 2.5));
        expect(state.population).toBe(20);
    });

    it('fresh state keeps plasmids and resets when prestiging', () => {
        const s = createFreshState({ plasmids: 42, resets: 3 });
        expect(s.plasmids).toBe(42);
        expect(s.resets).toBe(3);
        expect(s.phase).toBe(1);
    });
});
