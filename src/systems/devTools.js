// Pure Dev Mode helpers for rapid QA / production review.
// Never imported by canonical production formulas; always maintains canonical state invariants.
import { GENUS_DEF } from '../data/species.js';
import { CRAFTED_RESOURCES, RAW_RESOURCES } from '../data/resources.js';
import { initPlanetaryState } from '../core/state.js';
import {
    detectPrehistoricUnlocks,
    executePrehistoricAction,
    recalculatePrehistoricCaps,
} from './prehistoric.js';
import { jobScale, recalculatePlanetaryCapsAndMorale } from './planetaryEconomy.js';
import { hasTrait, isResourceActiveForSpecies } from './traits.js';
import { triggerPlanetaryEventById } from './events.js';

function ensureCellularStructs(state, minCounts = {}) {
    state.evolution.dna = 1;
    state.resource.DNA.display = true;
    for (const key of ['membrane', 'organelles', 'nucleus', 'eukaryotic_cell', 'mitochondria']) {
        if (!state.evolution[key]) {
            state.evolution[key] = { count: 0 };
        }
        const min = minCounts[key] || 0;
        if (state.evolution[key].count < min) {
            state.evolution[key].count = min;
        }
    }
    recalculatePrehistoricCaps(state);
}

export function devFillResources(state) {
    if (state.race.species === 'protoplasm') {
        state.evolution.dna = 1;
        state.resource.DNA.display = true;
        recalculatePrehistoricCaps(state);
        state.resource.RNA.amount = state.resource.RNA.max;
        state.resource.DNA.amount = state.resource.DNA.max;
        detectPrehistoricUnlocks(state);
        return true;
    }

    recalculatePlanetaryCapsAndMorale(state);
    for (const def of RAW_RESOURCES) {
        const res = state.resource?.[def.id];
        if (!res) continue;
        if (def.id === 'Knowledge' || def.id === 'Money') {
            res.display = true;
        }
        if (res.display && res.max > 0) {
            res.amount = res.max;
        }
    }
    for (const def of CRAFTED_RESOURCES) {
        const res = state.resource?.[def.id];
        if (res?.display) {
            res.amount = (res.amount || 0) + 25;
        }
    }
    return true;
}

export function devBoostCellular(state) {
    if (state.race.species !== 'protoplasm') return false;
    ensureCellularStructs(state);
    state.evolution.membrane.count += 4;
    state.evolution.organelles.count += 4;
    state.evolution.nucleus.count += 2;
    state.evolution.eukaryotic_cell.count += 4;
    state.evolution.mitochondria.count += 2;
    if (!state.tech.evo) state.tech.evo = 1;
    recalculatePrehistoricCaps(state);
    state.resource.RNA.amount = state.resource.RNA.max;
    state.resource.DNA.amount = state.resource.DNA.max;
    return true;
}

export function devAddAcceleratedDays(state, days = 120) {
    state.settings.at = Math.min(11520, (state.settings.at || 0) + days);
    state.settings.atEnabled = true;
    return state.settings.at;
}

export function devJumpToGenusFork(state) {
    if (state.race.species !== 'protoplasm') return false;
    // Ensures RNA.max >= 350 and DNA.max >= 350 after midLoop recalculation
    ensureCellularStructs(state, {
        membrane: 10,
        organelles: 6,
        nucleus: 4,
        eukaryotic_cell: 8,
        mitochondria: 4,
    });
    state.tech = {
        evo: 5,
        evo_animal: 1,
        evo_insectoid: 1,
        evo_mammals: 1,
        evo_eggshell: 1,
    };
    state.evolution.final = 80;
    recalculatePrehistoricCaps(state);
    state.resource.RNA.amount = state.resource.RNA.max;
    state.resource.DNA.amount = state.resource.DNA.max;
    return true;
}

export function devJumpToSentienceReady(state, genusId = 'humanoid') {
    if (state.race.species !== 'protoplasm') return false;
    const validGenus = GENUS_DEF[genusId] ? genusId : 'humanoid';
    ensureCellularStructs(state, {
        membrane: 10,
        organelles: 8,
        nucleus: 5,
        eukaryotic_cell: 8,
        mitochondria: 4,
    });
    state.tech = {
        evo: 7,
        [`evo_${validGenus}`]: 2,
    };
    state.evolution.final = 100;
    recalculatePrehistoricCaps(state);
    state.resource.RNA.amount = state.resource.RNA.max;
    state.resource.DNA.amount = state.resource.DNA.max;
    return true;
}

export function devTriggerSentienceNow(state, genusId = 'humanoid', rng = Math.random) {
    if (state.race.species !== 'protoplasm') return { ok: false, reason: 'already_sentient' };
    devJumpToSentienceReady(state, genusId);
    return executePrehistoricAction(state, 'sentience', rng);
}

export function devAddCitizens(state, count = 5) {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return false;
    if (!state.resource?.[species]) {
        initPlanetaryState(state);
    }

    const delta = Math.max(1, Math.trunc(count));
    const currentPop = Math.floor(state.resource[species]?.amount ?? 0);
    const targetPop = currentPop + delta;
    const perHouse = jobScale(state, 1) || 1;
    const neededHouses = Math.ceil(targetPop / perHouse);

    const city = state.city || (state.city = {});
    city.basic_housing = {
        ...(city.basic_housing || {}),
        count: Math.max(city.basic_housing?.count || 0, neededHouses),
    };

    recalculatePlanetaryCapsAndMorale(state);
    state.resource[species].amount = Math.min(state.resource[species].max, targetPop);

    const dJob = state.civic?.d_job || 'unemployed';
    if (state.civic?.[dJob]) {
        state.civic[dJob].workers = (state.civic[dJob].workers || 0) + delta;
    }
    if (dJob === 'unemployed' && state.civic) {
        state.civic.free = (state.civic.free || 0) + delta;
    }
    return true;
}

export function devUnlockEra(state, era = 'civilized') {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return false;
    if (!state.resource?.[species]) {
        initPlanetaryState(state);
    }

    state.tech = state.tech || {};
    const setMinTech = (k, v) => {
        state.tech[k] = Math.max(state.tech[k] ?? 0, v);
    };

    // Civilized baseline
    setMinTech('primitive', 3);
    setMinTech('housing', 1);
    setMinTech('agriculture', 1);
    setMinTech('mining', 1);
    setMinTech('storage', 1);
    setMinTech('science', 1);
    setMinTech('currency', 1);
    setMinTech('hunting', 1);

    if (state.city?.calendar && !state.city.calendar.day) {
        state.city.calendar.day = 1;
    }

    for (const id of ['Food', 'Stone', 'Knowledge', 'Money', 'Furs']) {
        if (state.resource[id] && isResourceActiveForSpecies(state, id)) {
            state.resource[id].display = true;
        }
    }
    if (state.civic?.farmer && !hasTrait(state, 'carnivore')) {
        state.civic.farmer.display = true;
    }
    if (state.civic?.quarry_worker && !hasTrait(state, 'sappy')) {
        state.civic.quarry_worker.display = true;
    }

    if (era === 'discovery') {
        setMinTech('mining', 4);
        setMinTech('cement', 1);
        setMinTech('foundry', 1);
        setMinTech('theatre', 1);
        setMinTech('banking', 1);
        setMinTech('science', 2);
        setMinTech('container', 1);
        setMinTech('high_tech', 1);
        setMinTech('commerce', 1);
        setMinTech('housing', 2);

        for (const id of ['Copper', 'Iron', 'Coal', 'Cement', 'Plywood', 'Brick', 'Wrought_Iron']) {
            if (state.resource[id] && isResourceActiveForSpecies(state, id)) {
                state.resource[id].display = true;
            }
        }
        if (state.civic?.craftsman) {
            state.civic.craftsman.display = true;
        }
    }

    recalculatePlanetaryCapsAndMorale(state);
    return true;
}

export function devTriggerEvent(state, eventId = 'inspiration', rng = Math.random) {
    return triggerPlanetaryEventById(state, eventId, rng);
}
