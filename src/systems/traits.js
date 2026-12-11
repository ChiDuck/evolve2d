// Pure JS Trait query and economic modifier system. Zero DOM/Preact imports.
import { getCombinedTraitsForSpecies } from '../data/species.js';
import { TRAIT_REGISTRY } from '../data/traits.js';

const WEAK_JOBS = new Set(['lumberjack', 'miner', 'coal_miner', 'quarry_worker']);
const STRONG_JOBS = new Set(['hunter', 'farmer', 'lumberjack', 'quarry_worker']);
const TOUGH_JOBS = new Set(['miner', 'coal_miner']);
const SCIENCE_JOBS = new Set(['professor', 'scientist']);
const FACTORY_JOBS = new Set(['cement_worker']);

/**
 * Returns true if the active species or explicit `state.race` flags grant `traitId`.
 */
export function hasTrait(state, traitId) {
    const race = state?.race;
    if (!race) return false;
    if (race[traitId] === false || race[traitId] === 0) return false;
    if (race[traitId]) return true;
    const speciesTraits = getCombinedTraitsForSpecies(race.species);
    return speciesTraits.includes(traitId);
}

/**
 * Returns the canonical rank-1 `vars` array for `traitId`.
 */
export function getTraitVars(state, traitId) {
    return TRAIT_REGISTRY[traitId]?.vars ?? [];
}

/**
 * Returns all active trait IDs for the current state (species traits + explicit race flags).
 */
export function getActiveTraits(state) {
    const race = state?.race;
    if (!race) return [];
    const active = new Set(getCombinedTraitsForSpecies(race.species));
    for (const key of Object.keys(race)) {
        if (key in TRAIT_REGISTRY) {
            if (race[key]) {
                active.add(key);
            } else {
                active.delete(key);
            }
        }
    }
    return [...active];
}

/**
 * Computes the combined M1.1 trait productivity multiplier for a given `jobId`.
 */
export function getJobTraitMultiplier(state, jobId) {
    let multiplier = 1;
    const calendar = state?.city?.calendar || {};
    const temp = calendar.temp ?? 1;
    const weather = calendar.weather ?? 2;
    const season = calendar.season ?? 0;
    const moon = calendar.moon ?? 0;

    if (hasTrait(state, 'high_pop')) {
        multiplier *= getTraitVars(state, 'high_pop')[1] / 100;
    }

    if (hasTrait(state, 'weak') && WEAK_JOBS.has(jobId)) {
        multiplier *= 1 - getTraitVars(state, 'weak')[0] / 100;
    }

    if (hasTrait(state, 'strong') && STRONG_JOBS.has(jobId)) {
        multiplier *= getTraitVars(state, 'strong')[1];
    }

    if (hasTrait(state, 'tough') && TOUGH_JOBS.has(jobId)) {
        multiplier *= 1 + getTraitVars(state, 'tough')[0] / 100;
    }

    if (hasTrait(state, 'toxic') && FACTORY_JOBS.has(jobId)) {
        multiplier *= 1 + getTraitVars(state, 'toxic')[2] / 100;
    }

    if (hasTrait(state, 'cold_blooded') && !SCIENCE_JOBS.has(jobId) && !FACTORY_JOBS.has(jobId)) {
        const [coldPenaltyPct, hotBonusPct] = getTraitVars(state, 'cold_blooded');
        if (temp === 0) multiplier *= 1 - coldPenaltyPct / 100;
        else if (temp === 2) multiplier *= 1 + hotBonusPct / 100;

        if (weather === 0) multiplier *= 1 - coldPenaltyPct / 100;
        else if (weather === 2) multiplier *= 1 + hotBonusPct / 100;
    }

    if (hasTrait(state, 'hivemind') && jobId !== 'farmer') {
        const workers = state?.civic?.[jobId]?.workers ?? 0;
        const baseBreakpoint = getTraitVars(state, 'hivemind')[0];
        const highPop = hasTrait(state, 'high_pop');
        const breakpoint = highPop ? baseBreakpoint * getTraitVars(state, 'high_pop')[0] : baseBreakpoint;
        const scale = highPop ? 0.5 / breakpoint : 0.05;
        if (workers <= breakpoint) {
            const start = 1 - breakpoint * scale;
            multiplier *= workers * scale + start;
        } else {
            const mod = highPop ? 0.985 : 0.98;
            multiplier *= 1 + (1 - Math.pow(mod, workers - breakpoint));
        }
    }

    if (hasTrait(state, 'lazy') && temp === 2) {
        multiplier *= 1 - getTraitVars(state, 'lazy')[0] / 100;
    }

    if (hasTrait(state, 'hibernator') && season === 3) {
        multiplier *= 1 - getTraitVars(state, 'hibernator')[1] / 100;
    }

    if (hasTrait(state, 'selenophobia')) {
        const maxBonus = getTraitVars(state, 'selenophobia')[0];
        const moonDist = moon > 14 ? 28 - moon : moon;
        multiplier *= 1 + (maxBonus - moonDist) / 100;
    }

    if (hasTrait(state, 'intelligent')) {
        const [profPct, sciPct] = getTraitVars(state, 'intelligent');
        const professors = state?.civic?.professor?.workers ?? 0;
        const scientists = state?.civic?.scientist?.workers ?? 0;
        multiplier *= 1 + (professors * profPct + scientists * sciPct) / 100;
    }

    return multiplier;
}

/**
 * Returns the i18n display name key for a resource, accounting for `sappy` and `flier`.
 */
export function getResourceDisplayNameKey(state, resId) {
    if (resId === 'Stone') {
        if (hasTrait(state, 'sappy')) return 'resource_Amber_name';
        if (hasTrait(state, 'flier')) return 'resource_Clay_name';
    }
    if (resId === 'Brick' && hasTrait(state, 'flier')) {
        return 'resource_Mud_Brick_name';
    }
    return `resource_${resId}_name`;
}

/**
 * Returns whether a resource is active/available for the current species.
 */
export function isResourceActiveForSpecies(state, resId) {
    if ((resId === 'Lumber' || resId === 'Plywood') && hasTrait(state, 'kindling_kindred')) {
        return false;
    }
    if (resId === 'Cement' && hasTrait(state, 'flier')) {
        return false;
    }
    return true;
}

/**
 * Returns additive adjustment to planetary building `costMultiplier` creep for `buildingId`.
 */
export function getCostCreepAdjustment(state, buildingId) {
    let delta = 0;

    if (hasTrait(state, 'small')) {
        delta -= getTraitVars(state, 'small')[0];
    }
    if (hasTrait(state, 'large')) {
        delta += getTraitVars(state, 'large')[0];
    }
    if (hasTrait(state, 'pack_mentality')) {
        const [housingDelta, cottageDelta] = getTraitVars(state, 'pack_mentality');
        if (buildingId === 'basic_housing') delta += housingDelta;
        else if (buildingId === 'cottage') delta -= cottageDelta;
    }
    if (hasTrait(state, 'solitary')) {
        const [housingDelta, cottageDelta] = getTraitVars(state, 'solitary');
        if (buildingId === 'basic_housing') delta -= housingDelta;
        else if (buildingId === 'cottage') delta += cottageDelta;
    }
    if (hasTrait(state, 'tunneler') && (buildingId === 'mine' || buildingId === 'coal_mine')) {
        delta -= getTraitVars(state, 'tunneler')[0];
    }

    return delta;
}

/**
 * Returns the storage capacity multiplier from traits (`pack_rat`).
 */
export function getStorageTraitMultiplier(state) {
    if (hasTrait(state, 'pack_rat')) {
        return 1 + getTraitVars(state, 'pack_rat')[1] / 100;
    }
    return 1;
}

/**
 * Returns Food upkeep per citizen per second after applying species traits.
 */
export function getCitizenFoodUpkeepPerSec(state) {
    let upkeep = 1;
    const season = state?.city?.calendar?.season ?? 0;

    if (hasTrait(state, 'high_pop')) {
        upkeep /= getTraitVars(state, 'high_pop')[0];
    }
    if (hasTrait(state, 'high_metabolism')) {
        upkeep *= 1 + getTraitVars(state, 'high_metabolism')[0] / 100;
    }
    if (hasTrait(state, 'gluttony')) {
        upkeep *= 1 + getTraitVars(state, 'gluttony')[0] / 100;
    }
    if (hasTrait(state, 'sticky')) {
        upkeep *= 1 - getTraitVars(state, 'sticky')[0] / 100;
    }
    if (hasTrait(state, 'hibernator') && season === 3) {
        upkeep *= 1 - getTraitVars(state, 'hibernator')[0] / 100;
    }

    return upkeep;
}

/**
 * Returns non-weather trait morale delta (`optimistic`, `pessimistic`, `playful`).
 */
export function getTraitMoraleDelta(state, calendar) {
    let delta = 0;

    if (hasTrait(state, 'optimistic')) {
        delta += getTraitVars(state, 'optimistic')[0];
    }
    if (hasTrait(state, 'pessimistic')) {
        delta -= getTraitVars(state, 'pessimistic')[0];
    }
    if (hasTrait(state, 'playful')) {
        const hunters = state?.civic?.hunter?.workers ?? 0;
        delta += hunters * getTraitVars(state, 'playful')[0];
    }

    return delta;
}
