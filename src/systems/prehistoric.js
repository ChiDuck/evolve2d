// Pure headless Prehistoric simulation engine — zero DOM/canvas/Preact imports.
import { initPlanetaryState } from '../core/state.js';
import { PREHISTORIC_ACTIONS, PREHISTORIC_ACTION_MAP } from '../data/prehistoric.js';
import { GENUS_DEF, getCombinedTraitsForSpecies, getSpeciesForGenus } from '../data/species.js';

export function modRes(state, resId, delta) {
    const res = state.resource[resId];
    if (!res) return 0;
    const prev = res.amount;
    res.amount = Math.max(0, Math.min(res.max, res.amount + delta));
    return res.amount - prev;
}

export function recalculatePrehistoricCaps(state) {
    if (state.race.species !== 'protoplasm') return;
    const base = 100;
    const mitoCount = state.evolution.mitochondria?.count || 0;
    const memCount = state.evolution.membrane?.count || 0;
    const eukCount = state.evolution.eukaryotic_cell?.count || 0;

    state.resource.RNA.max = base + memCount * (mitoCount * 5 + 5);
    state.resource.DNA.max = base + eukCount * (mitoCount * 10 + 10);
    state.resource.RNA.amount = Math.min(state.resource.RNA.amount, state.resource.RNA.max);
    state.resource.DNA.amount = Math.min(state.resource.DNA.amount, state.resource.DNA.max);
}

export function detectPrehistoricUnlocks(state) {
    if (state.race.species !== 'protoplasm') return false;
    let unlocked = false;

    if (state.resource.RNA.amount >= 2 && !state.evolution.dna) {
        state.evolution.dna = 1;
        state.resource.DNA.display = true;
        unlocked = true;
    } else if (state.resource.RNA.amount >= 10 && !state.evolution.membrane) {
        state.evolution.membrane = { count: 0 };
        unlocked = true;
    } else if (state.resource.DNA.amount >= 4 && !state.evolution.organelles) {
        state.evolution.organelles = { count: 0 };
        unlocked = true;
    } else if ((state.evolution.organelles?.count || 0) >= 2 && !state.evolution.nucleus) {
        state.evolution.nucleus = { count: 0 };
        unlocked = true;
    } else if ((state.evolution.nucleus?.count || 0) >= 1 && !state.evolution.eukaryotic_cell) {
        state.evolution.eukaryotic_cell = { count: 0 };
        unlocked = true;
    } else if ((state.evolution.eukaryotic_cell?.count || 0) >= 1 && !state.evolution.mitochondria) {
        state.evolution.mitochondria = { count: 0 };
        unlocked = true;
    } else if (state.evolution.mitochondria && !state.tech.evo) {
        state.tech.evo = 1;
        unlocked = true;
    }

    return unlocked;
}

export function tickPrehistoricFast(state, dtSec = 0.25) {
    if (state.race.species !== 'protoplasm') return;

    const globalMultiplier = 1;
    let rnaPerSec = 0;
    let dnaPerSec = 0;

    // Nucleus converts up to `count` * 2 RNA into `increment * (evo >= 5 ? 2 : 1)` DNA
    if (state.evolution.nucleus && state.resource.DNA.amount < state.resource.DNA.max) {
        let increment = state.evolution.nucleus.count;
        while (state.resource.RNA.amount < increment * 2 && increment > 0) {
            increment--;
        }
        if (increment > 0) {
            const rnaConsumed = increment * 2;
            const dnaProduced = (state.tech.evo || 0) >= 5 ? increment * 2 : increment;
            modRes(state, 'DNA', dnaProduced * globalMultiplier * dtSec);
            modRes(state, 'RNA', -(rnaConsumed * dtSec));
            dnaPerSec += dnaProduced * globalMultiplier;
            rnaPerSec -= rnaConsumed;
        }
    }

    // Organelles generate RNA
    if (state.evolution.organelles) {
        let rnaMult = 1;
        if ((state.tech.evo || 0) >= 2) {
            rnaMult += 1;
        }
        const rnaGain = state.evolution.organelles.count * rnaMult * globalMultiplier;
        modRes(state, 'RNA', rnaGain * dtSec);
        rnaPerSec += rnaGain;
    }

    state.resource.RNA.diff = rnaPerSec;
    state.resource.DNA.diff = dnaPerSec;

    detectPrehistoricUnlocks(state);
}

export function tickPrehistoricMid(state) {
    recalculatePrehistoricCaps(state);
}

export function tickPrehistoricLong(state) {
    state.stats.days += 1;
    state.stats.tdays += 1;
    state.city.calendar.day += 1;
}

export function getActionCost(state, actionId, offset = 0) {
    const def = PREHISTORIC_ACTION_MAP[actionId];
    if (!def || !def.cost) return {};
    return def.cost(state, offset);
}

export function isActionVisible(state, actionId) {
    if (state.race.species !== 'protoplasm') return false;
    const def = PREHISTORIC_ACTION_MAP[actionId];
    if (!def) return false;
    return Boolean(def.condition(state));
}

export function getVisiblePrehistoricActions(state) {
    if (state.race.species !== 'protoplasm') return [];
    return PREHISTORIC_ACTIONS.filter((a) => a.condition(state));
}

export function canAffordCost(state, costObj) {
    for (const [resId, amount] of Object.entries(costObj)) {
        if ((state.resource[resId]?.amount || 0) < amount) {
            return false;
        }
    }
    return true;
}

export function canEverAffordCost(state, costObj) {
    for (const [resId, amount] of Object.entries(costObj)) {
        if ((state.resource[resId]?.max || 0) < amount) {
            return false;
        }
    }
    return true;
}

export function payCost(state, costObj) {
    if (!canAffordCost(state, costObj)) return false;
    for (const [resId, amount] of Object.entries(costObj)) {
        state.resource[resId].amount = Math.max(0, state.resource[resId].amount - amount);
    }
    return true;
}

export function gatherRnaCanonical(state, count = 1) {
    if (state.race.species !== 'protoplasm') return 0;
    if (!state.resource.RNA.display) return 0;
    const steps = Math.max(1, Math.floor(count));
    const gained = modRes(state, 'RNA', steps);
    detectPrehistoricUnlocks(state);
    return gained;
}

export function formDnaCanonical(state, count = 1) {
    if (state.race.species !== 'protoplasm') return 0;
    if (!state.resource.DNA.display) return 0;
    const steps = Math.max(1, Math.floor(count));
    const room = Math.floor(state.resource.DNA.max - state.resource.DNA.amount);
    const affordable = Math.floor(state.resource.RNA.amount / 2);
    const formed = Math.min(steps, room, affordable);
    if (formed <= 0) return 0;
    state.resource.RNA.amount -= formed * 2;
    modRes(state, 'DNA', formed);
    detectPrehistoricUnlocks(state);
    return formed;
}

export function getActiveGenus(state) {
    for (const genusId of Object.keys(GENUS_DEF)) {
        if ((state.tech[`evo_${genusId}`] || 0) >= 2) {
            return genusId;
        }
    }
    return 'humanoid';
}

export function executePrehistoricAction(state, actionId, rng = Math.random) {
    if (state.race.species !== 'protoplasm') return { ok: false, reason: 'not_prehistoric' };
    const def = PREHISTORIC_ACTION_MAP[actionId];
    if (!def || !def.condition(state)) {
        return { ok: false, reason: 'unavailable' };
    }
    const cost = def.cost(state);
    if (!payCost(state, cost)) {
        return { ok: false, reason: 'unaffordable' };
    }

    if (def.isSentience) {
        const genusId = getActiveGenus(state);
        const candidates = getSpeciesForGenus(genusId);
        const idx = Math.floor(rng() * candidates.length) % candidates.length;
        const chosen = candidates[idx];
        state.tech.evo = 8;
        state.race.genus = genusId;
        state.race.species = chosen.id;
        const traits = getCombinedTraitsForSpecies(chosen.id);
        for (const traitId of traits) {
            state.race[traitId] = 1;
        }
        initPlanetaryState(state);
        return { ok: true, sentience: true, genus: genusId, species: chosen.id, traits };
    }

    def.apply(state);
    recalculatePrehistoricCaps(state);
    detectPrehistoricUnlocks(state);
    return { ok: true, actionId };
}
