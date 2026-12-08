import { beforeEach, describe, expect, it, vi } from 'vitest';
import { state } from '../src/core/state.js';
import { tickSimulation } from '../src/systems/simulation.js';
import { DAY_SECONDS, DAYS_PER_SEASON } from '../src/config/constants.js';
import { civState, freshState, seq } from './helpers.js';

describe('calendar', () => {
    beforeEach(() => freshState());

    it('advances a day every DAY_SECONDS', () => {
        tickSimulation(DAY_SECONDS - 0.01);
        expect(state.day).toBe(1);
        tickSimulation(0.02);
        expect(state.day).toBe(2);
    });

    it('speed multiplies simulated time', () => {
        state.speed = 2;
        tickSimulation(DAY_SECONDS / 2 + 0.001);
        expect(state.day).toBe(2);
    });

    it('rolls season after DAYS_PER_SEASON and year after 4 seasons', () => {
        state.day = DAYS_PER_SEASON;
        state.seasonIdx = 3;
        tickSimulation(DAY_SECONDS);
        expect(state.day).toBe(1);
        expect(state.seasonIdx).toBe(0);
        expect(state.year).toBe(1);
    });

    it('re-rolls weather every 3 days and notifies the hook', () => {
        state.day = 2;
        const onWeatherChange = vi.fn();
        tickSimulation(DAY_SECONDS, { onWeatherChange }, seq(0.6));
        expect(state.day).toBe(3);
        expect(state.weatherIdx).toBe(2); // floor(0.6 * 4)
        expect(onWeatherChange).toHaveBeenCalledOnce();
    });

    it('winter snow when rng < 0.55', () => {
        state.day = 2;
        state.seasonIdx = 3;
        tickSimulation(DAY_SECONDS, {}, seq(0.1));
        expect(state.weatherIdx).toBe(4);
    });
});

describe('resources', () => {
    it('accrues phase 1 rates and clamps to cap', () => {
        freshState();
        state.evo.organelles = 5;
        tickSimulation(1);
        expect(state.res.rna).toBeCloseTo(6);
        tickSimulation(0.1);
        state.res.rna = 99.9;
        tickSimulation(1);
        expect(state.res.rna).toBe(100);
    });

    it('never goes negative', () => {
        civState({ population: 2, jobs: { farmer: 0, lumberjack: 0 } });
        state.res.food = 0.1;
        tickSimulation(1);
        expect(state.res.food).toBe(0);
    });
});

describe('population & raids (phase 2)', () => {
    it('grows population and calls hook', () => {
        civState({ buildings: { basic_housing: 2 } }); // maxPop 6
        state.popGrowth = 0.999;
        const onPopulationGrow = vi.fn();
        tickSimulation(0.1, { onPopulationGrow });
        expect(state.population).toBe(3);
        expect(onPopulationGrow).toHaveBeenCalledOnce();
        expect(state.logs[0].text).toContain('3/6');
    });

    it('does not grow above housing cap', () => {
        civState();
        state.popGrowth = 0.999;
        tickSimulation(1);
        expect(state.population).toBe(2);
    });

    it('spawns a raid when cooldown expires (pop >= 6)', () => {
        civState({ population: 6, raidCooldown: 0.05 });
        const onRaid = vi.fn();
        tickSimulation(0.1, { onRaid, canRaid: () => true }, seq(0.5));
        expect(onRaid).toHaveBeenCalledOnce();
        expect(state.raidCooldown).toBeCloseTo(55 + 0.5 * 35);
    });

    it('waits while raiders are still on the map', () => {
        civState({ population: 6, raidCooldown: 0.05 });
        const onRaid = vi.fn();
        tickSimulation(0.1, { onRaid, canRaid: () => false });
        expect(onRaid).not.toHaveBeenCalled();
        expect(state.raidCooldown).toBeLessThan(0);
    });
});
