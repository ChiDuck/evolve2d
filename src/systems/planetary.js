// Pure JS Planetary unified tick orchestrator — zero Preact/DOM/canvas imports.
import { advanceCalendarDay } from './seasons.js';
import {
    recalculatePlanetaryCapsAndMorale,
    tickPlanetaryEconomyFast,
    tickPlanetaryPopulationLong,
} from './planetaryEconomy.js';
import { tickPlanetaryEvents } from './events.js';

function isPlanetaryActive(state) {
    return Boolean(state?.race?.species && state.race.species !== 'protoplasm');
}

/**
 * Fast loop (250ms): advances Planetary resource production, upkeep, and crafting.
 */
export function tickPlanetaryFast(state, dtSec = 0.25, rng = Math.random) {
    if (!isPlanetaryActive(state)) return;
    tickPlanetaryEconomyFast(state, dtSec, rng);
}

/**
 * Mid loop (1s): recalculates Planetary storage caps, job limits, and morale.
 */
export function tickPlanetaryMid(state) {
    if (!isPlanetaryActive(state)) return;
    recalculatePlanetaryCapsAndMorale(state);
}

/**
 * Long loop (5s / 1 game day): advances calendar/weather, population growth, and random events.
 */
export function tickPlanetaryLong(state, rng = Math.random) {
    if (!isPlanetaryActive(state)) return;

    const preSundial = !(state.city?.calendar?.day > 0);
    advanceCalendarDay(state, rng);
    if (state.stats) {
        state.stats.tdays = (state.stats.tdays || 0) + 1;
        if (preSundial) {
            state.stats.days = (state.stats.days || 0) + 1;
        }
    }

    tickPlanetaryPopulationLong(state, rng);
    tickPlanetaryEvents(state, rng);
    recalculatePlanetaryCapsAndMorale(state);
}
