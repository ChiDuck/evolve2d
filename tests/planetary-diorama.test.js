import { describe, it, expect } from 'vitest';
import { h } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { createFreshState, initPlanetaryState } from '../src/core/state.js';
import { DioramaCanvas } from '../src/ui/DioramaCanvas.jsx';
import {
    CLUSTER_REWARD_MAX,
    CLUSTER_REWARD_MIN,
    computePlanetaryClusterEcology,
    computeVisualEconomyTelemetry,
    getSpeciesHarvestTypes,
    rollClusterReward,
} from '../src/world/planetary/diorama.js';

function makePlanetaryState(species = 'human') {
    const state = createFreshState(1000);
    state.race.species = species;
    initPlanetaryState(state);
    state.resource.Food.display = true;
    state.resource.Lumber.display = true;
    state.resource.Stone.display = true;
    return state;
}

describe('Planetary Diorama — Harvest Types, Ecology & Telemetry', () => {
    it('rolls cluster rewards strictly within [3, 7]', () => {
        expect(CLUSTER_REWARD_MIN).toBe(3);
        expect(CLUSTER_REWARD_MAX).toBe(7);
        expect(rollClusterReward(() => 0)).toBe(3);
        expect(rollClusterReward(() => 0.999)).toBe(7);
    });

    it('filters getSpeciesHarvestTypes strictly by species traits and resource display flags', () => {
        const human = makePlanetaryState('human');
        const humanTypes = getSpeciesHarvestTypes(human);
        expect(humanTypes.map((t) => t.resId)).toEqual(['Food', 'Lumber', 'Stone']);
        expect(humanTypes.find((t) => t.resId === 'Stone').styleId).toBe('stone');

        // Ent (kindling_kindred + sappy): zero Lumber, Amber-styled Stone
        const ent = makePlanetaryState('entish');
        ent.resource.Lumber.display = false;
        const entTypes = getSpeciesHarvestTypes(ent);
        expect(entTypes.map((t) => t.resId)).toEqual(['Food', 'Stone']);
        expect(entTypes.some((t) => t.resId === 'Lumber')).toBe(false);
        expect(entTypes.find((t) => t.resId === 'Stone').styleId).toBe('amber');
        expect(entTypes.find((t) => t.resId === 'Stone').labelKey).toBe('resource_Amber_name');

        // Plant with Food.display = false (and sappy): zero Food, Amber-styled Stone
        const cacti = makePlanetaryState('cacti');
        cacti.resource.Food.display = false;
        const cactiTypes = getSpeciesHarvestTypes(cacti);
        expect(cactiTypes.map((t) => t.resId)).toEqual(['Lumber', 'Stone']);
        expect(cactiTypes.some((t) => t.resId === 'Food')).toBe(false);
        expect(cactiTypes.find((t) => t.resId === 'Stone').styleId).toBe('amber');

        // Furs / Copper / Iron must never spawn as manual clusters
        human.resource.Furs.display = true;
        human.resource.Copper.display = true;
        human.resource.Iron.display = true;
        expect(getSpeciesHarvestTypes(human).map((t) => t.resId)).toEqual(['Food', 'Lumber', 'Stone']);
    });

    it('scales cluster ecology by Settlement Tier, season, weather, and Morale', () => {
        const camp = makePlanetaryState('human');
        camp.resource.human.amount = 2; // Camp (tier 1)
        camp.city.calendar.season = 0; // Spring
        camp.city.calendar.weather = 2; // Sunny
        camp.city.morale.current = 100;

        const ecoCamp = computePlanetaryClusterEcology(camp);
        expect(ecoCamp.tierIndex).toBe(1);
        expect(ecoCamp.tierId).toBe('camp');
        expect(ecoCamp.seasonalWeights.Food).toBeGreaterThan(ecoCamp.seasonalWeights.Stone);

        const city = makePlanetaryState('human');
        city.resource.human.amount = 300; // City (tier 5)
        city.city.calendar.season = 3; // Winter
        city.city.calendar.weather = 0; // Precip
        city.city.morale.current = 125;

        const ecoCity = computePlanetaryClusterEcology(city);
        expect(ecoCity.tierIndex).toBe(5);
        expect(ecoCity.tierId).toBe('city');
        expect(ecoCity.maxClusters).toBeGreaterThan(ecoCamp.maxClusters);
        expect(ecoCity.spawnIntervalSec).toBeLessThan(ecoCamp.spawnIntervalSec);
        expect(ecoCity.pioneerSpeed).toBeGreaterThan(ecoCamp.pioneerSpeed);
        expect(ecoCity.seasonalWeights.Stone).toBeGreaterThan(ecoCity.seasonalWeights.Food);
    });

    it('computes Visual Economy Telemetry for MAX crates, famine, and festive morale', () => {
        const state = makePlanetaryState('human');
        state.resource.Food.amount = 10;
        state.resource.Food.diff = 1;
        state.resource.Lumber.amount = state.resource.Lumber.max;
        state.city.morale.current = 100;

        const t1 = computeVisualEconomyTelemetry(state);
        expect(t1.overflowingResources).toEqual(['Lumber']);
        expect(t1.isFamine).toBe(false);
        expect(t1.isFestive).toBe(false);

        state.resource.Food.amount = 0;
        state.resource.Food.diff = -2.5;
        state.city.morale.current = 125;

        const t2 = computeVisualEconomyTelemetry(state);
        expect(t2.isFamine).toBe(true);
        expect(t2.isFestive).toBe(true);
    });

    it('renders DioramaCanvas with Planetary Settlement Tier chip and Pioneer hint', () => {
        const state = makePlanetaryState('human');
        state.resource.human.amount = 10; // Hamlet (tier 2)
        const html = renderToString(
            h(DioramaCanvas, {
                state,
                getState: () => state,
                mode: 'split',
                lang: 'en',
            })
        );
        expect(html).toContain('Hamlet');
        expect(html).toContain('steer Pioneer');
    });
});
