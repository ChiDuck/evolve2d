import { describe, it, expect } from 'vitest';
import { createFreshState, initPlanetaryState } from '../src/core/state.js';
import { GENUS_DEF, SPECIES_DEF, getCombinedTraitsForSpecies } from '../src/data/species.js';
import { TRAIT_REGISTRY } from '../src/data/traits.js';
import {
    hasTrait,
    getTraitVars,
    getActiveTraits,
    getJobTraitMultiplier,
    getResourceDisplayNameKey,
    isResourceActiveForSpecies,
    getCostCreepAdjustment,
    getStorageTraitMultiplier,
    getCitizenFoodUpkeepPerSec,
    getTraitMoraleDelta,
} from '../src/systems/traits.js';
import {
    advanceCalendarDay,
    getSeasonModifiers,
    getSeasonNameKey,
    getWeatherNameKey,
    getTempNameKey,
    getMoonNameKey,
} from '../src/systems/seasons.js';

function makePlanetaryState(species = 'human', overrides = {}) {
    const state = createFreshState(1000);
    state.race.species = species;
    initPlanetaryState(state);
    if (overrides.calendar) {
        Object.assign(state.city.calendar, overrides.calendar);
    }
    if (overrides.race) {
        Object.assign(state.race, overrides.race);
    }
    if (overrides.civic) {
        Object.assign(state.civic, overrides.civic);
    }
    return state;
}

describe('Seasons & Calendar (Issue 02)', () => {
    it('does not advance calendar when day === 0 and advances day, seasons, year, moon, and weather when day > 0', () => {
        const state = makePlanetaryState('human', {
            calendar: { day: 0, year: 0, season: 0, moon: 0, orbit: 365 },
        });
        advanceCalendarDay(state, () => 0.99);
        expect(state.city.calendar.day).toBe(0);

        // Sundial researched -> day = 1
        state.city.calendar.day = 1;
        advanceCalendarDay(state, () => 0.99); // no weather roll (0.99 * 5 >= 1)
        expect(state.city.calendar.day).toBe(2);
        expect(state.city.calendar.moon).toBe(1);
        expect(state.city.calendar.season).toBe(0); // Spring

        // Season transitions across 365-day orbit (seasonLength = 91)
        state.city.calendar.day = 91;
        advanceCalendarDay(state, () => 0.99); // day 92 -> Summer (1)
        expect(state.city.calendar.season).toBe(1);

        state.city.calendar.day = 182;
        advanceCalendarDay(state, () => 0.99); // day 183 -> Autumn (2)
        expect(state.city.calendar.season).toBe(2);

        state.city.calendar.day = 273;
        advanceCalendarDay(state, () => 0.99); // day 274 -> Winter (3)
        expect(state.city.calendar.season).toBe(3);

        // Orbit rollover -> day 1, year 1, Spring (0)
        state.city.calendar.day = 365;
        state.city.calendar.moon = 27;
        advanceCalendarDay(state, () => 0.99);
        expect(state.city.calendar.day).toBe(1);
        expect(state.city.calendar.year).toBe(1);
        expect(state.city.calendar.season).toBe(0);
        expect(state.city.calendar.moon).toBe(0);
    });

    it('rolls weather deterministically and clamps Summer/Winter temperatures', () => {
        // Summer cannot drop to Cold (0) even if temp roll is 0
        const summerState = makePlanetaryState('human', {
            calendar: { day: 100, year: 0, season: 1, weather: 2, temp: 2, wind: 0, moon: 0, orbit: 365 },
        });
        advanceCalendarDay(summerState, () => 0); // triggers weather (0), tempRoll=0, skyRoll=0 (precip), windRoll=0 (windy)
        expect(summerState.city.calendar.weather).toBe(0);
        expect(summerState.city.calendar.wind).toBe(1);
        expect(summerState.city.calendar.temp).toBe(1);

        // Winter cannot rise to Hot (2) even if temp roll is 2
        const winterState = makePlanetaryState('human', {
            calendar: { day: 300, year: 0, season: 3, weather: 2, temp: 1, wind: 0, moon: 0, orbit: 365 },
        });
        const winterSeq = [0, 0.9, 0.9, 0.9, 0.9]; // trigger=0, tempRoll=2, skyRoll=4 (sunny), windRoll=2 (calm), bias skip
        let idx = 0;
        advanceCalendarDay(winterState, () => winterSeq[idx++] ?? 0.9);
        expect(winterState.city.calendar.temp).toBe(1);
        expect(winterState.city.calendar.weather).toBe(2);
    });

    it('maps season, weather, temperature, and moon phase to canonical i18n keys', () => {
        expect(getSeasonNameKey(0)).toBe('season_spring');
        expect(getSeasonNameKey(1)).toBe('season_summer');
        expect(getSeasonNameKey(2)).toBe('season_autumn');
        expect(getSeasonNameKey(3)).toBe('season_winter');

        expect(getTempNameKey({ temp: 0 })).toBe('cold');
        expect(getTempNameKey({ temp: 1 })).toBe('moderate');
        expect(getTempNameKey({ temp: 2 })).toBe('hot');

        expect(getWeatherNameKey({ weather: 0, temp: 0, wind: 0 })).toBe('snow');
        expect(getWeatherNameKey({ weather: 0, temp: 0, wind: 1 })).toBe('snowstorm');
        expect(getWeatherNameKey({ weather: 0, temp: 1, wind: 0 })).toBe('rain');
        expect(getWeatherNameKey({ weather: 0, temp: 1, wind: 1 })).toBe('thunderstorm');
        expect(getWeatherNameKey({ weather: 1, temp: 1, wind: 0 })).toBe('cloudy');
        expect(getWeatherNameKey({ weather: 1, temp: 1, wind: 1 })).toBe('cloudy_windy');
        expect(getWeatherNameKey({ weather: 2, temp: 1, wind: 0 })).toBe('sunny');
        expect(getWeatherNameKey({ weather: 2, temp: 2, wind: 1 })).toBe('sunny_windy');

        expect(getMoonNameKey({ moon: 0 })).toBe('moon1');
        expect(getMoonNameKey({ moon: 3 })).toBe('moon2');
        expect(getMoonNameKey({ moon: 7 })).toBe('moon3');
        expect(getMoonNameKey({ moon: 10 })).toBe('moon4');
        expect(getMoonNameKey({ moon: 14 })).toBe('moon5');
        expect(getMoonNameKey({ moon: 18 })).toBe('moon6');
        expect(getMoonNameKey({ moon: 21 })).toBe('moon7');
        expect(getMoonNameKey({ moon: 25 })).toBe('moon8');
    });

    it('computes seasonal foodMultiplier and trait-modified weather/season morale', () => {
        // Spring year 1, sunny calm moderate -> food 1.1, seasonMorale +5, weatherMorale +2
        const humanSpring = makePlanetaryState('human', {
            calendar: { day: 10, year: 1, season: 0, weather: 2, temp: 1, wind: 0, moon: 0 },
        });
        expect(getSeasonModifiers(humanSpring)).toMatchObject({
            foodMultiplier: 1.1,
            seasonMorale: 5,
            weatherMorale: 2,
        });

        // Cold snow -> food 0.7, cold cloudy -> food 0.85
        const coldSnow = makePlanetaryState('human', {
            calendar: { day: 300, year: 1, season: 3, weather: 0, temp: 0, wind: 0, moon: 0 },
        });
        expect(getSeasonModifiers(coldSnow).foodMultiplier).toBe(0.7);
        expect(getSeasonModifiers(coldSnow).seasonMorale).toBe(-5);

        const coldCloudy = makePlanetaryState('human', {
            calendar: { day: 300, year: 1, season: 3, weather: 1, temp: 0, wind: 0, moon: 0 },
        });
        expect(getSeasonModifiers(coldCloudy).foodMultiplier).toBe(0.85);

        // Leathery (pterodacti): Winter -2, Thunderstorm -2, Rain 0
        const leatheryWinter = makePlanetaryState('pterodacti', {
            calendar: { day: 300, year: 1, season: 3, weather: 0, temp: 1, wind: 1, moon: 0 },
        });
        expect(getSeasonModifiers(leatheryWinter).seasonMorale).toBe(-2);
        expect(getSeasonModifiers(leatheryWinter).weatherMorale).toBe(-2);

        leatheryWinter.city.calendar.wind = 0; // Rain
        expect(getSeasonModifiers(leatheryWinter).weatherMorale).toBe(0);

        // Skittish (cacti): Thunderstorm -12
        const skittishStorm = makePlanetaryState('cacti', {
            calendar: { day: 100, year: 1, season: 1, weather: 0, temp: 1, wind: 1, moon: 0 },
        });
        expect(getSeasonModifiers(skittishStorm).weatherMorale).toBe(-12);

        // Nyctophilia (shroomi): Sunny -5, Cloudy +2
        const nyctoSunny = makePlanetaryState('shroomi', {
            calendar: { day: 100, year: 1, season: 1, weather: 2, temp: 1, wind: 0, moon: 0 },
        });
        expect(getSeasonModifiers(nyctoSunny).weatherMorale).toBe(-5);
        nyctoSunny.city.calendar.weather = 1;
        expect(getSeasonModifiers(nyctoSunny).weatherMorale).toBe(2);
    });
});

describe('Trait Registry & Queries (Issue 02)', () => {
    it('covers every trait across all 10 Genera and 30 Species with vars, m11Effects, and deferredM12', () => {
        const allSpeciesTraits = new Set();
        for (const genus of Object.values(GENUS_DEF)) {
            for (const t of genus.traits) allSpeciesTraits.add(t);
        }
        for (const sp of Object.values(SPECIES_DEF)) {
            for (const t of sp.traits) allSpeciesTraits.add(t);
        }

        expect(allSpeciesTraits.size).toBe(86);
        for (const traitId of allSpeciesTraits) {
            const entry = TRAIT_REGISTRY[traitId];
            expect(entry, `Missing TRAIT_REGISTRY entry for ${traitId}`).toBeDefined();
            expect(Array.isArray(entry.vars)).toBe(true);
            expect(typeof entry.deferredM12).toBe('boolean');
            expect(entry.m11Effects).toBeDefined();
        }
    });

    it('queries active traits and vars by species or explicit race flags', () => {
        const ent = makePlanetaryState('entish');
        expect(hasTrait(ent, 'sappy')).toBe(true);
        expect(hasTrait(ent, 'kindling_kindred')).toBe(true);
        expect(hasTrait(ent, 'carnivore')).toBe(false);
        expect(getTraitVars(ent, 'kindling_kindred')).toEqual([5]);
        expect(getActiveTraits(ent)).toEqual(getCombinedTraitsForSpecies('entish'));
    });

    it('enforces distinct species economic rules for Carnivore, Plant (Sappy), Ent (Kindling Kindred), Insectoid (High Pop), and Humanoid', () => {
        // Humanoid (human): baseline
        const human = makePlanetaryState('human', {
            calendar: { day: 10, year: 0, season: 0, weather: 1, temp: 1, wind: 0, moon: 0 },
        });
        expect(getResourceDisplayNameKey(human, 'Stone')).toBe('resource_Stone_name');
        expect(isResourceActiveForSpecies(human, 'Lumber')).toBe(true);
        expect(isResourceActiveForSpecies(human, 'Cement')).toBe(true);
        expect(getJobTraitMultiplier(human, 'farmer')).toBe(1);
        expect(getCitizenFoodUpkeepPerSec(human)).toBe(1);
        expect(getCostCreepAdjustment(human, 'mine')).toBe(0);
        expect(getStorageTraitMultiplier(human)).toBe(1);

        // Carnivore (cath): carnivore active, lazy -10% in Hot (temp=2)
        const cath = makePlanetaryState('cath', {
            calendar: { day: 100, year: 0, season: 1, weather: 2, temp: 2, wind: 0, moon: 0 },
        });
        expect(hasTrait(cath, 'carnivore')).toBe(true);
        expect(getJobTraitMultiplier(cath, 'hunter')).toBeCloseTo(0.9, 5);

        // Plant (pinguicula): sappy -> Amber, sticky -> 0.8 food upkeep
        const plant = makePlanetaryState('pinguicula');
        expect(getResourceDisplayNameKey(plant, 'Stone')).toBe('resource_Amber_name');
        expect(isResourceActiveForSpecies(plant, 'Lumber')).toBe(true);
        expect(getCitizenFoodUpkeepPerSec(plant)).toBeCloseTo(0.8, 5);

        // Ent (entish): sappy + kindling_kindred -> Lumber & Plywood inactive, Stone -> Amber
        const ent = makePlanetaryState('entish');
        expect(getResourceDisplayNameKey(ent, 'Stone')).toBe('resource_Amber_name');
        expect(isResourceActiveForSpecies(ent, 'Lumber')).toBe(false);
        expect(isResourceActiveForSpecies(ent, 'Plywood')).toBe(false);
        expect(isResourceActiveForSpecies(ent, 'Stone')).toBe(true);

        // Insectoid (antid): high_pop (/4) + high_metabolism (*1.05) -> 0.2625 food upkeep, 0.26 worker effectiveness, tunneler -> -0.01 mine creep
        const antid = makePlanetaryState('antid', {
            calendar: { day: 10, year: 0, season: 0, weather: 1, temp: 1, wind: 0, moon: 0 },
        });
        expect(getCitizenFoodUpkeepPerSec(antid)).toBeCloseTo(0.2625, 5);
        expect(getJobTraitMultiplier(antid, 'farmer')).toBeCloseTo(0.26, 5);
        expect(getCostCreepAdjustment(antid, 'mine')).toBeCloseTo(-0.01, 5);
        expect(getCostCreepAdjustment(antid, 'coal_mine')).toBeCloseTo(-0.01, 5);
        expect(getCostCreepAdjustment(antid, 'basic_housing')).toBe(0);
    });

    it('applies cold_blooded, flier, selenophobia, pack_rat, hibernator, and morale trait deltas', () => {
        // Cold Blooded (gecko): cold+rain -> 0.8 * 0.8 = 0.64 on farmer, 1.0 on scientist; optimistic -> +10 morale
        const gecko = makePlanetaryState('gecko', {
            calendar: { day: 300, year: 0, season: 3, weather: 0, temp: 0, wind: 0, moon: 0 },
        });
        expect(getJobTraitMultiplier(gecko, 'farmer')).toBeCloseTo(0.64, 5);
        expect(getJobTraitMultiplier(gecko, 'scientist')).toBe(1);
        expect(getTraitMoraleDelta(gecko, gecko.city.calendar)).toBe(10);

        // Avian / Flier (arraak): Clay & Mud Brick, Cement inactive, selenophobia +4% at New Moon (0), pessimistic vs optimistic
        const arraak = makePlanetaryState('arraak', {
            calendar: { day: 10, year: 0, season: 0, weather: 1, temp: 1, wind: 0, moon: 0 },
        });
        expect(getResourceDisplayNameKey(arraak, 'Stone')).toBe('resource_Clay_name');
        expect(getResourceDisplayNameKey(arraak, 'Brick')).toBe('resource_Mud_Brick_name');
        expect(isResourceActiveForSpecies(arraak, 'Cement')).toBe(false);
        expect(getJobTraitMultiplier(arraak, 'farmer')).toBeCloseTo(1.04, 5);
        arraak.city.calendar.moon = 14; // Full moon -> dist 14 -> 1 + (4 - 14)/100 = 0.90
        expect(getJobTraitMultiplier(arraak, 'farmer')).toBeCloseTo(0.9, 5);

        const pterodacti = makePlanetaryState('pterodacti');
        expect(getTraitMoraleDelta(pterodacti, pterodacti.city.calendar)).toBe(-2);

        // Small + Pack Rat (kobold): storage 1.05, creep -0.01
        const kobold = makePlanetaryState('kobold');
        expect(getStorageTraitMultiplier(kobold)).toBeCloseTo(1.05, 5);
        expect(getCostCreepAdjustment(kobold, 'mine')).toBeCloseTo(-0.01, 5);

        // Hibernator (moldling): Winter food upkeep 0.75, job multiplier 0.92
        const moldling = makePlanetaryState('moldling', {
            calendar: { day: 300, year: 0, season: 3, weather: 1, temp: 1, wind: 0, moon: 0 },
        });
        expect(getCitizenFoodUpkeepPerSec(moldling)).toBeCloseTo(0.75, 5);
        expect(getJobTraitMultiplier(moldling, 'farmer')).toBeCloseTo(0.92, 5);
    });
});
