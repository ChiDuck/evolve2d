// Pure JS Planetary Buildings, Cost Creep & Settlement Tier System.
// Zero DOM/canvas/Preact imports.
import { BUILDING_MAP, M11_BUILDINGS } from '../data/buildings.js';
import { modPlanetaryRes, recalculatePlanetaryCapsAndMorale } from './planetaryEconomy.js';
import { getCostCreepAdjustment, hasTrait } from './traits.js';

const MIN_CREEP_MULTIPLIER = 1.005;

/**
 * Applies canonical global `adjustCosts` trait & tech modifiers to a cost map.
 * @param {object} state
 * @param {Record<string, number>} rawCosts
 * @param {object} [options]
 * @param {boolean} [options.skipKindlingRemove]
 * @returns {Record<string, number>}
 */
export function applyAdjustCosts(state, rawCosts, options = {}) {
    const costs = { ...rawCosts };

    // Cement tech discount
    const cementTech = state?.tech?.cement ?? 0;
    if (costs.Cement > 0 && cementTech >= 2) {
        const discount = cementTech >= 3 ? 0.8 : 0.9;
        costs.Cement = Math.round(costs.Cement * discount);
    }

    // Flier: Stone -25%, Cement replaced by Stone
    if (hasTrait(state, 'flier') && (costs.Stone !== undefined || costs.Cement !== undefined)) {
        const stone = costs.Stone ?? 0;
        const cement = costs.Cement ?? 0;
        if (cement > 0 && stone > 0) {
            costs.Stone = Math.round(stone * 0.75 + cement * 1.8 * 0.75);
        } else if (cement > 0) {
            costs.Stone = Math.round(cement * 1.75 * 0.75);
        } else if (stone > 0) {
            costs.Stone = Math.round(stone * 0.75);
        }
        delete costs.Cement;
    }

    // Kindling Kindred: remove Lumber/Plywood, +5% to other non-Structs costs
    if (
        !options.skipKindlingRemove &&
        hasTrait(state, 'kindling_kindred') &&
        (costs.Lumber !== undefined || costs.Plywood !== undefined)
    ) {
        delete costs.Lumber;
        delete costs.Plywood;
        for (const [resId, val] of Object.entries(costs)) {
            if (resId !== 'Structs' && val > 0) {
                costs[resId] = Math.round(val * 1.05);
            }
        }
    }

    // Hollow bones: Plywood, Brick, Wrought_Iron -5%
    if (hasTrait(state, 'hollow_bones')) {
        for (const resId of ['Plywood', 'Brick', 'Wrought_Iron']) {
            if (costs[resId] > 0) {
                costs[resId] = Math.round(costs[resId] * 0.95);
            }
        }
    }

    // Heavy: Stone, Cement, Wrought_Iron +5%
    if (hasTrait(state, 'heavy')) {
        for (const resId of ['Stone', 'Cement', 'Wrought_Iron']) {
            if (costs[resId] > 0) {
                costs[resId] = Math.round(costs[resId] * 1.05);
            }
        }
    }

    // Smart / Dumb on Knowledge
    if (costs.Knowledge > 0) {
        if (hasTrait(state, 'smart')) {
            costs.Knowledge = Math.round(costs.Knowledge * 0.9);
        } else if (hasTrait(state, 'dumb')) {
            costs.Knowledge = Math.round(costs.Knowledge * 1.05);
        }
    }

    return costs;
}

/**
 * Computes canonical building cost with `costMultiplier` creep and trait overrides.
 */
export function getBuildingCost(state, buildingId, offset = 0) {
    const def = BUILDING_MAP[buildingId];
    if (!def) return {};

    const count = state?.city?.[buildingId]?.count ?? 0;
    const effectiveCount = count + offset;
    const creepDelta = getCostCreepAdjustment(state, buildingId);
    const kindling = hasTrait(state, 'kindling_kindred');
    let usedKindlingOverride = false;

    const rawCosts = {};
    for (const [resId, spec] of Object.entries(def.costs)) {
        if (spec.maxTech && (state?.tech?.[spec.maxTech.key] ?? 0) >= spec.maxTech.lt) {
            continue;
        }
        if (spec.minTech && (state?.tech?.[spec.minTech.key] ?? 0) < spec.minTech.gte) {
            continue;
        }

        let targetRes = resId;
        if (kindling && spec.kindlingOverride) {
            targetRes = spec.kindlingOverride;
            usedKindlingOverride = true;
        }

        if (typeof spec.freeBelow === 'number' && effectiveCount < spec.freeBelow) {
            rawCosts[targetRes] = 0;
            continue;
        }

        const mult = Math.max(MIN_CREEP_MULTIPLIER, spec.creep + creepDelta);
        const val = Math.round(mult ** effectiveCount * spec.base) + (spec.flatOffset ?? 0);
        rawCosts[targetRes] = Math.max(0, val);
    }

    return applyAdjustCosts(state, rawCosts, { skipKindlingRemove: usedKindlingOverride });
}

export function isBuildingVisible(state, def) {
    if (!def || !state?.race?.species || state.race.species === 'protoplasm') return false;
    if (def.m12Gated) return false;

    if (def.not_trait) {
        for (const traitId of def.not_trait) {
            if (hasTrait(state, traitId)) return false;
        }
    }
    if (def.trait) {
        for (const traitId of def.trait) {
            if (!hasTrait(state, traitId)) return false;
        }
    }
    if (def.reqs) {
        for (const [techKey, minLevel] of Object.entries(def.reqs)) {
            if ((state.tech?.[techKey] ?? 0) < minLevel) return false;
        }
    }
    if (def.condition && !def.condition(state, hasTrait)) {
        return false;
    }
    return true;
}

/**
 * Returns all M1.1 buildings currently unlocked and eligible for the player's species.
 */
export function getVisibleBuildings(state) {
    return M11_BUILDINGS.filter((def) => isBuildingVisible(state, def));
}

/**
 * Returns true if the player has enough resources to purchase `buildingId`.
 */
export function canAffordBuilding(state, buildingId) {
    const def = BUILDING_MAP[buildingId];
    if (!def || !isBuildingVisible(state, def)) return false;
    const costs = getBuildingCost(state, buildingId);
    for (const [resId, amount] of Object.entries(costs)) {
        if (amount <= 0) continue;
        if ((state.resource?.[resId]?.amount ?? 0) < amount) return false;
    }
    return true;
}

function applyBuildingPurchaseEffects(state, buildingId) {
    const resource = state.resource || {};
    const civic = state.civic || {};

    if (buildingId === 'mine' && resource.Copper) {
        resource.Copper.display = true;
    } else if (buildingId === 'coal_mine' && resource.Coal) {
        resource.Coal.display = true;
    } else if (buildingId === 'foundry') {
        if (civic.craftsman) civic.craftsman.display = true;
        for (const craftedId of ['Plywood', 'Brick', 'Wrought_Iron']) {
            if (craftedId === 'Plywood' && hasTrait(state, 'kindling_kindred')) continue;
            if (resource[craftedId]) resource[craftedId].display = true;
        }
    }
}

/**
 * Purchases one `buildingId` if visible and affordable, deducts resources,
 * updates city state & caps, and returns true on success.
 */
export function buyBuilding(state, buildingId) {
    if (!canAffordBuilding(state, buildingId)) return false;
    const costs = getBuildingCost(state, buildingId);
    for (const [resId, amount] of Object.entries(costs)) {
        if (amount > 0) {
            modPlanetaryRes(state, resId, -amount);
        }
    }

    const city = state.city || (state.city = {});
    const entry = city[buildingId] || (city[buildingId] = { count: 0 });
    entry.count = (entry.count ?? 0) + 1;

    applyBuildingPurchaseEffects(state, buildingId);
    recalculatePlanetaryCapsAndMorale(state);
    return true;
}

/**
 * Adjusts active (`on`) count for toggleable buildings (`sawmill`, `mine`, `coal_mine`).
 */
export function toggleBuilding(state, buildingId, delta = 1) {
    const def = BUILDING_MAP[buildingId];
    if (!def || !def.toggleable) return false;
    const entry = state?.city?.[buildingId];
    const count = entry?.count ?? 0;
    if (count <= 0) return false;

    const currentOn = entry.on ?? 0;
    const nextOn = Math.max(0, Math.min(count, currentOn + Math.trunc(delta)));
    if (nextOn === currentOn) return false;
    entry.on = nextOn;
    return true;
}

const SETTLEMENT_TIERS = [
    { maxPop: 5, tierIndex: 1, id: 'camp', nameKey: 'tab_city1' },
    { maxPop: 20, tierIndex: 2, id: 'hamlet', nameKey: 'tab_city2' },
    { maxPop: 75, tierIndex: 3, id: 'village', nameKey: 'tab_city3' },
    { maxPop: 250, tierIndex: 4, id: 'town', nameKey: 'tab_city4' },
    { maxPop: Infinity, tierIndex: 5, id: 'city', nameKey: 'tab_city5' },
];

/**
 * Computes canonical Settlement Tier (`Camp` -> `City`) from raw citizen count.
 */
export function computeSettlementTier(state) {
    const species = state?.race?.species;
    const citizens = species ? (state?.resource?.[species]?.amount ?? 0) : 0;
    const tier = SETTLEMENT_TIERS.find((t) => citizens <= t.maxPop) || SETTLEMENT_TIERS[4];
    return { tierIndex: tier.tierIndex, id: tier.id, nameKey: tier.nameKey };
}

export { M11_BUILDINGS, BUILDING_MAP };
