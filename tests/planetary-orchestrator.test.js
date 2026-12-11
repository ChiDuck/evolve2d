import { describe, it, expect } from 'vitest';
import { createFreshState, initPlanetaryState } from '../src/core/state.js';
import {
    tickPlanetaryFast,
    tickPlanetaryMid,
    tickPlanetaryLong,
} from '../src/systems/planetary.js';

describe('Planetary Unified Orchestrator (src/systems/planetary.js)', () => {
    it('is a no-op during Prehistoric (protoplasm)', () => {
        const s = createFreshState(0);
        const daysBefore = s.stats.days;
        tickPlanetaryFast(s, 0.25);
        tickPlanetaryMid(s);
        tickPlanetaryLong(s);
        expect(s.stats.days).toBe(daysBefore);
    });

    it('orchestrates fast, mid, and long ticks during Planetary', () => {
        const s = createFreshState(0);
        s.race.genus = 'humanoid';
        s.race.species = 'human';
        initPlanetaryState(s);

        s.resource.Food.display = true;
        s.resource.human.amount = 2;
        s.resource.human.max = 5;
        s.civic.farmer.display = true;
        s.civic.farmer.workers = 2;
        s.city.farm = { count: 1 };
        s.city.calendar.day = 1;
        s.events.timer = 1;

        tickPlanetaryMid(s);
        expect(s.city.morale.cap).toBeGreaterThanOrEqual(100);

        const foodBefore = s.resource.Food.amount;
        tickPlanetaryFast(s, 1, () => 0.5);
        expect(s.resource.Food.amount).toBeGreaterThan(foodBefore);

        const daysBefore = s.stats.days;
        tickPlanetaryLong(s, () => 0);
        expect(s.city.calendar.day).toBe(2);
        expect(s.stats.days).toBe(daysBefore + 1);
        expect(s.events.history.length).toBeGreaterThanOrEqual(1);
    });
});
