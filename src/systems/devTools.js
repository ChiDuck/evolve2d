// Pure Dev Mode helpers for rapid QA / production review.
// Never imported by canonical production formulas; always maintains canonical state invariants.
import { GENUS_DEF } from '../data/species.js';
import {
    detectPrehistoricUnlocks,
    executePrehistoricAction,
    recalculatePrehistoricCaps,
} from './prehistoric.js';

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
    if (state.race.species !== 'protoplasm') return false;
    state.evolution.dna = 1;
    state.resource.DNA.display = true;
    recalculatePrehistoricCaps(state);
    state.resource.RNA.amount = state.resource.RNA.max;
    state.resource.DNA.amount = state.resource.DNA.max;
    detectPrehistoricUnlocks(state);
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
