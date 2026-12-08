// Fixed-step-free economy simulation: calendar, weather, resource accrual,
// population growth and raid timer. Pure logic: all world/UI side effects are
// injected through `hooks`, randomness through `rng`, so it runs under Node.
import { DAY_SECONDS, DAYS_PER_SEASON } from '../config/constants.js';
import { state } from '../core/state.js';
import { recalculateEconomy } from './economy.js';
import { addLog } from './log.js';

/**
 * @typedef {object} SimulationHooks
 * @property {() => void} [onWeatherChange]   weather was re-rolled
 * @property {() => void} [onPopulationGrow]  a citizen was born (after state update + log)
 * @property {() => boolean} [canRaid]        extra precondition for spawning a raid
 * @property {() => void} [onRaid]            spawn a raid now
 */

/**
 * Advance the simulation by `dt` real seconds (scaled by state.speed).
 * @param {number} dt
 * @param {SimulationHooks} [hooks]
 * @param {() => number} [rng]
 */
export function tickSimulation(dt, hooks = {}, rng = Math.random) {
    const simDt = dt * state.speed;
    recalculateEconomy();

    // Calendar & Weather progression (1 Evolve day = DAY_SECONDS real seconds at 1x)
    state.dayProgress += simDt;
    if (state.dayProgress >= DAY_SECONDS) {
        state.dayProgress -= DAY_SECONDS;
        state.day++;
        if (state.day > DAYS_PER_SEASON) {
            state.day = 1;
            state.seasonIdx = (state.seasonIdx + 1) % 4;
            if (state.seasonIdx === 0) state.year++;
        }
        // Roll weather every 3 days
        if (state.day % 3 === 0) {
            if (state.seasonIdx === 3 && rng() < 0.55) {
                state.weatherIdx = 4; // Snow in winter
            } else {
                state.weatherIdx = Math.floor(rng() * 4);
            }
            hooks.onWeatherChange?.();
        }
    }

    // Apply resource rates
    for (const [key, rate] of Object.entries(state.rates)) {
        if (!rate) continue;
        const cap = state.caps[key];
        state.res[key] = (state.res[key] || 0) + rate * simDt;
        if (state.res[key] < 0) state.res[key] = 0;
        if (cap !== undefined && state.res[key] > cap) state.res[key] = cap;
    }

    // Population growth in Phase 2
    if (state.phase === 2) {
        if (state.population < state.maxPop && state.res.food > 5) {
            state.popGrowth += simDt * 0.14 * (state.morale / 100);
            if (state.popGrowth >= 1) {
                state.popGrowth = 0;
                state.population++;
                // Auto-assign new citizen to farmer if food negative, else idle
                if ((state.rates.food || 0) < 0) {
                    state.jobs.farmer = (state.jobs.farmer || 0) + 1;
                }
                hooks.onPopulationGrow?.();
                addLog(`Một cư dân mới đã gia nhập! (Dân số: ${state.population}/${state.maxPop})`, 'good');
            }
        }

        // Raid timer (only after Military tech or pop >= 6)
        if (state.tech.military || state.population >= 6) {
            state.raidCooldown -= simDt;
            if (state.raidCooldown <= 0 && (hooks.canRaid ? hooks.canRaid() : true)) {
                hooks.onRaid?.();
                state.raidCooldown = 55 + rng() * 35;
            }
        }
    }
}
