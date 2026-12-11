// Pure JS Planetary Research & 3-Era Tech Tree Execution.
// Zero DOM/canvas/Preact imports.
import { M11_TECHS, TECH_MAP } from '../data/tech.js';
import { applyAdjustCosts } from './planetaryBuildings.js';
import { modPlanetaryRes, recalculatePlanetaryCapsAndMorale } from './planetaryEconomy.js';
import { hasTrait } from './traits.js';

function isTechEligible(state, def) {
    if (!def || !state?.race?.species || state.race.species === 'protoplasm') return false;
    if (def.m12Gated) return false;

    const [grantKey, grantLevel] = def.grant;
    if ((state.tech?.[grantKey] ?? 0) >= grantLevel) return false;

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
        for (const [reqKey, minLevel] of Object.entries(def.reqs)) {
            if ((state.tech?.[reqKey] ?? 0) < minLevel) return false;
        }
    }
    return true;
}

/**
 * Returns all M1.1 technologies currently available to research.
 */
export function getAvailableTechs(state) {
    return M11_TECHS.filter((def) => isTechEligible(state, def));
}

/**
 * Returns all M1.1 technologies whose grant level is already satisfied in `state.tech`.
 */
export function getResearchedTechs(state) {
    if (!state?.tech) return [];
    return M11_TECHS.filter((def) => {
        const [grantKey, grantLevel] = def.grant;
        return (state.tech[grantKey] ?? 0) >= grantLevel;
    });
}

/**
 * Computes the effective resource cost for `techId` after trait adjustments.
 */
export function getTechCost(state, techId) {
    const def = TECH_MAP[techId];
    if (!def) return {};
    const kindling = hasTrait(state, 'kindling_kindred');
    const baseCost = kindling && def.kindlingCost ? def.kindlingCost : def.cost;
    return applyAdjustCosts(state, baseCost, {
        skipKindlingRemove: Boolean(kindling && def.kindlingCost),
    });
}

/**
 * Returns true if `techId` is currently available and affordable.
 */
export function canAffordTech(state, techId) {
    const def = TECH_MAP[techId];
    if (!def || !isTechEligible(state, def)) return false;
    const costs = getTechCost(state, techId);
    for (const [resId, amount] of Object.entries(costs)) {
        if (amount <= 0) continue;
        if ((state.resource?.[resId]?.amount ?? 0) < amount) return false;
    }
    return true;
}

function applyTechUnlockSideEffects(state, def) {
    const resource = state.resource || {};
    const civic = state.civic || {};
    const [grantKey, grantLevel] = def.grant;

    if (def.id === 'sundial') {
        if (state.city?.calendar && !state.city.calendar.day) {
            state.city.calendar.day = 1;
        }
        if (resource.Knowledge) resource.Knowledge.display = true;
    } else if (grantKey === 'agriculture' && grantLevel === 1) {
        if (resource.Food) resource.Food.display = true;
        if (civic.farmer) civic.farmer.display = true;
    } else if (grantKey === 'hunting' && grantLevel === 1) {
        if (resource.Furs) resource.Furs.display = true;
    } else if (grantKey === 'currency' && grantLevel === 1) {
        if (resource.Money) resource.Money.display = true;
    } else if (grantKey === 'mining') {
        if (grantLevel === 1) {
            if (resource.Stone) resource.Stone.display = true;
            if (civic.quarry_worker && !hasTrait(state, 'sappy')) {
                civic.quarry_worker.display = true;
            }
        } else if (grantLevel === 2 && resource.Copper) {
            resource.Copper.display = true;
        } else if (grantLevel === 3 && resource.Iron) {
            resource.Iron.display = true;
        } else if (grantLevel === 4 && resource.Coal) {
            resource.Coal.display = true;
        }
    } else if (grantKey === 'cement' && grantLevel === 1) {
        if (resource.Cement && !hasTrait(state, 'flier')) {
            resource.Cement.display = true;
        }
    } else if (grantKey === 'science' && grantLevel === 1) {
        if (resource.Knowledge) resource.Knowledge.display = true;
    }
}

/**
 * Researches `techId` if eligible and affordable, deducting costs, granting `state.tech`,
 * and applying unlock side effects.
 */
export function researchTech(state, techId) {
    if (!canAffordTech(state, techId)) return false;
    const def = TECH_MAP[techId];
    const costs = getTechCost(state, techId);
    for (const [resId, amount] of Object.entries(costs)) {
        if (amount > 0) {
            modPlanetaryRes(state, resId, -amount);
        }
    }

    state.tech = state.tech || {};
    const [grantKey, grantLevel] = def.grant;
    state.tech[grantKey] = Math.max(state.tech[grantKey] ?? 0, grantLevel);

    applyTechUnlockSideEffects(state, def);
    recalculatePlanetaryCapsAndMorale(state);
    return true;
}

export { M11_TECHS, TECH_MAP };
