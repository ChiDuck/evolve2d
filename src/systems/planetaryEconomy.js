// Pure headless Planetary Economy simulation engine — zero DOM/canvas/Preact imports.
import { isPlanetary } from '../core/state.js';
import { JOB_DEFS, JOB_MAP } from '../data/jobs.js';
import { CRAFT_RECIPES, CRAFT_RECIPE_MAP } from '../data/recipes.js';
import { CRAFTED_RESOURCES, RAW_RESOURCES, RAW_RESOURCE_MAP } from '../data/resources.js';
import { getSeasonModifiers } from './seasons.js';
import {
    getCitizenFoodUpkeepPerSec,
    getJobTraitMultiplier,
    getStorageTraitMultiplier,
    getTraitMoraleDelta,
    getTraitVars,
    hasTrait,
} from './traits.js';

const STRONG_WORKER_JOBS = new Set([
    'hunter',
    'forager',
    'farmer',
    'lumberjack',
    'quarry_worker',
    'crystal_miner',
    'scavenger',
]);

export function jobScale(state, num) {
    return hasTrait(state, 'high_pop') ? num * getTraitVars(state, 'high_pop')[0] : num;
}

export function highPopAdjust(state, num) {
    return hasTrait(state, 'high_pop') ? num / getTraitVars(state, 'high_pop')[0] : num;
}

export function workerScale(state, num, jobId) {
    if (hasTrait(state, 'strong') && STRONG_WORKER_JOBS.has(jobId)) {
        return num * getTraitVars(state, 'strong')[1];
    }
    return num;
}

export function getStorageMultiplier(state) {
    const techStorage = state?.tech?.storage ?? 1;
    let mult = (techStorage - 1) * 1.25 + 1;
    if (techStorage >= 4) {
        mult *= 3;
    } else if (techStorage >= 3) {
        mult *= 1.5;
    }
    mult *= getStorageTraitMultiplier(state);
    return mult;
}

function buildingCount(state, id) {
    return state?.city?.[id]?.count ?? 0;
}

/**
 * Recalculates storage caps, citizen pop cap, job max/display, and city morale (midLoop).
 */
export function recalculatePlanetaryCapsAndMorale(state) {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return;

    const city = state.city || (state.city = {});
    const tech = state.tech || {};
    const civic = state.civic || {};
    const resource = state.resource || {};

    // Citizen cap from housing buildings (preserve existing manual cap if no housing buildings exist)
    const housingSlots =
        buildingCount(state, 'basic_housing') * 1 +
        buildingCount(state, 'cottage') * 2 +
        buildingCount(state, 'lodge') * 1 +
        (tech.farm ? buildingCount(state, 'farm') : 0);
    if (resource[species] && (housingSlots > 0 || city.basic_housing || city.cottage || city.lodge)) {
        resource[species].max = jobScale(state, housingSlots);
        resource[species].amount = Math.min(resource[species].amount, resource[species].max);
    }

    // Storage caps
    const storageMult = getStorageMultiplier(state);
    const sheds = buildingCount(state, 'shed');

    for (const def of RAW_RESOURCES) {
        const res = resource[def.id];
        if (!res) continue;
        let cap = def.max;

        if (def.id === 'Money') {
            const bankPerBuilding =
                (tech.banking ?? 0) >= 5 ? 9000 : (tech.banking ?? 0) >= 3 ? 4000 : 1800;
            const bankCap = buildingCount(state, 'bank') * bankPerBuilding;
            const cottageCap = buildingCount(state, 'cottage') * (tech.home_safe ? 200 : 0);
            let moneyCap = cap + bankCap + cottageCap;
            if (hasTrait(state, 'paranoid')) moneyCap *= 1 - getTraitVars(state, 'paranoid')[0] / 100;
            if (hasTrait(state, 'hoarder')) moneyCap *= 1 + getTraitVars(state, 'hoarder')[0] / 100;
            cap = moneyCap;
        } else if (def.id === 'Knowledge') {
            let libCap = buildingCount(state, 'library') * (tech.science >= 4 ? 175 : 125);
            if (hasTrait(state, 'studious')) libCap *= 1 + getTraitVars(state, 'studious')[1] / 100;
            if (hasTrait(state, 'nearsighted')) libCap *= 1 - getTraitVars(state, 'nearsighted')[0] / 100;

            let uniCap = buildingCount(state, 'university') * 500;
            if (hasTrait(state, 'hard_of_hearing')) uniCap *= 1 - getTraitVars(state, 'hard_of_hearing')[0] / 100;
            if (hasTrait(state, 'curious')) {
                const citizens = resource[species]?.amount ?? 0;
                uniCap *= 1 + (citizens * getTraitVars(state, 'curious')[0]) / 100;
            }

            const wardenCap = buildingCount(state, 'wardenclyffe') * 1000;
            cap += libCap + uniCap + wardenCap;
        } else if (def.id === 'Food') {
            cap +=
                buildingCount(state, 'silo') * 500 +
                buildingCount(state, 'smokehouse') * 100 +
                buildingCount(state, 'compost') * 200;
        } else if (def.shedVal > 0) {
            cap += sheds * def.shedVal * storageMult;
            if (def.id === 'Lumber') {
                cap +=
                    buildingCount(state, 'lumber_yard') * 100 +
                    buildingCount(state, 'sawmill') * 200;
            } else if (def.id === 'Stone') {
                cap += buildingCount(state, 'rock_quarry') * 100;
            }
        }

        res.max = cap;
        res.amount = Math.min(res.amount, res.max);
    }

    // Job max & display
    if (civic.lumberjack) {
        civic.lumberjack.display = !hasTrait(state, 'kindling_kindred');
    }
    if (civic.farmer) {
        civic.farmer.display =
            !hasTrait(state, 'carnivore') &&
            Boolean(tech.agriculture || buildingCount(state, 'farm') > 0 || civic.farmer.display);
    }
    const buildingJobLinks = [
        ['miner', 'mine', 1],
        ['coal_miner', 'coal_mine', 1],
        ['cement_worker', 'cement_plant', 2],
        ['entertainer', 'amphitheatre', 1],
        ['professor', 'university', 1],
        ['scientist', 'wardenclyffe', 2],
        ['banker', 'bank', 1],
        ['craftsman', 'foundry', 1],
    ];
    for (const [jobId, bId, perBuilding] of buildingJobLinks) {
        if (civic[jobId] && city[bId]) {
            const maxJobs = jobScale(state, buildingCount(state, bId) * perBuilding);
            civic[jobId].max = maxJobs;
            if (maxJobs > 0) civic[jobId].display = true;
        }
    }

    // Morale calculation
    const seasonMods = getSeasonModifiers(state);
    const traitMorale = getTraitMoraleDelta(state, city.calendar);
    const unemployedWorkers = civic.unemployed?.workers ?? 0;
    const unemployedPenalty = -highPopAdjust(state, unemployedWorkers);
    const entertainerWorkers = civic.entertainer?.workers ?? 0;
    const theatreLevel = tech.theatre ?? 1;
    const entertainmentBonus = workerScale(state, entertainerWorkers, 'entertainer') * theatreLevel;
    const homeless = civic.homeless ?? 0;
    const hunterWorkers = civic.hunter?.workers ?? 0;
    const hunterStress = hasTrait(state, 'playful')
        ? 0
        : -highPopAdjust(state, hunterWorkers) / 5;
    const stress = -(homeless / 2) + hunterStress;

    const moraleCap = 125 + buildingCount(state, 'amphitheatre');
    const mMin = 50 + (hasTrait(state, 'optimistic') ? getTraitVars(state, 'optimistic')[1] : 0);
    const motivatedBoost =
        (state.race?.motivated || 0) > 0 ? Math.ceil(state.race.motivated ** 0.4) : 0;
    const rawMorale =
        100 +
        seasonMods.seasonMorale +
        seasonMods.weatherMorale +
        traitMorale +
        motivatedBoost +
        unemployedPenalty +
        entertainmentBonus +
        stress;
    const current = Math.max(mMin, Math.min(moraleCap, rawMorale));

    city.morale = {
        current,
        cap: moraleCap,
        weather: seasonMods.weatherMorale,
        season: seasonMods.seasonMorale,
        unemployed: unemployedPenalty,
        entertainment: entertainmentBonus,
        stress,
        traits: traitMorale,
        motivated: motivatedBoost,
    };
}

/**
 * Modifies a planetary resource amount, respecting uncapped (`max < 0`) resources.
 */
export function modPlanetaryRes(state, resId, delta) {
    const res = state?.resource?.[resId];
    if (!res) return 0;
    const prev = res.amount;
    const cap = res.max < 0 ? Infinity : res.max;
    res.amount = Math.max(0, Math.min(cap, res.amount + delta));
    return res.amount - prev;
}

/**
 * Returns true if the player can afford every positive entry in `costObj`.
 */
export function canAffordPlanetaryCost(state, costObj) {
    if (!costObj) return true;
    for (const [resId, amount] of Object.entries(costObj)) {
        if (amount <= 0) continue;
        if ((state?.resource?.[resId]?.amount ?? 0) < amount) return false;
    }
    return true;
}

/**
 * Deducts every positive entry in `costObj` from `state.resource`.
 */
export function payPlanetaryCost(state, costObj) {
    if (!costObj) return;
    for (const [resId, amount] of Object.entries(costObj)) {
        if (amount > 0) {
            modPlanetaryRes(state, resId, -amount);
        }
    }
}

/**
 * Returns true if the player can manually gather `resId` in the current state.
 */
export function isManualGatherAllowed(state, resId) {
    if (!isPlanetary(state)) return false;
    const def = RAW_RESOURCE_MAP[resId];
    if (!def || !def.manualGather) return false;
    if (resId === 'Food' && hasTrait(state, 'fasting')) return false;
    if (resId === 'Lumber' && hasTrait(state, 'kindling_kindred')) return false;
    return Boolean(state.resource?.[resId]?.display);
}

/**
 * Executes a manual gather (`count = 1` for UI, `count = 3..7` for active Diorama clusters).
 */
export function gatherResourceCanonical(state, resId, count = 1) {
    if (!isManualGatherAllowed(state, resId)) return 0;
    const steps = Math.max(1, Math.floor(count));
    const perClick = hasTrait(state, 'strong') ? getTraitVars(state, 'strong')[0] : 1;
    return modPlanetaryRes(state, resId, steps * perClick);
}

export function getCraftInputRes(state, recipeId) {
    const recipe = CRAFT_RECIPE_MAP[recipeId];
    if (!recipe) return null;
    if (recipe.flierInputRes && hasTrait(state, 'flier')) {
        return recipe.flierInputRes;
    }
    return recipe.inputRes;
}

export function getCraftCost(state, recipeId, manual = true) {
    const recipe = CRAFT_RECIPE_MAP[recipeId];
    if (!recipe) return 0;
    let cost =
        recipe.flierBaseCost && hasTrait(state, 'flier') ? recipe.flierBaseCost : recipe.baseCost;
    if (hasTrait(state, 'wasteful')) {
        cost = Math.round(cost * (1 + getTraitVars(state, 'wasteful')[0] / 100));
    }
    if (!manual && hasTrait(state, 'high_pop')) {
        cost = Math.round(cost / getTraitVars(state, 'high_pop')[0]);
    }
    if (!manual && hasTrait(state, 'resourceful')) {
        cost *= 1 - getTraitVars(state, 'resourceful')[0] / 100;
    }
    return cost;
}

export function getCraftingRatio(state, recipeId) {
    const foundryCount = buildingCount(state, 'foundry');
    const foundryTech = state?.tech?.foundry ?? 0;
    const perFoundry = foundryTech >= 5 || foundryTech >= 2 ? 0.05 : 0.03;
    const apprenticeBonus = foundryTech >= 3 ? 0.1 : 0;
    const globalMult = getGlobalProductionMultiplier(state);
    return (1 + foundryCount * perFoundry + apprenticeBonus) * (foundryCount > 0 ? globalMult : 1);
}

export function getGlobalProductionMultiplier(state) {
    const morale = state?.city?.morale?.current ?? 100;
    return morale < 100 ? morale / 100 : 1 + (morale - 100) / 200;
}

/**
 * Manually crafts up to `count` batches of `recipeId`, deducting canonical raw materials.
 */
export function craftResourceCanonical(state, recipeId, count = 1) {
    if (!state?.race?.species || state.race.species === 'protoplasm') return 0;
    const recipe = CRAFT_RECIPE_MAP[recipeId];
    if (!recipe) return 0;
    if (recipe.disabledIfTrait && hasTrait(state, recipe.disabledIfTrait)) return 0;

    const steps = Math.max(1, Math.floor(count));
    const cost = getCraftCost(state, recipeId, true);
    const inputRes = getCraftInputRes(state, recipeId);
    const available = state.resource?.[inputRes]?.amount ?? 0;
    const affordable = Math.floor(available / cost);
    const crafted = Math.min(steps, affordable);
    if (crafted <= 0) return 0;

    modPlanetaryRes(state, inputRes, -(crafted * cost));
    const yieldPerBatch = getCraftingRatio(state, recipeId);
    return modPlanetaryRes(state, recipeId, crafted * yieldPerBatch);
}

/**
 * Moves `delta` workers between `state.civic.d_job` and `jobId`.
 */
export function assignJob(state, jobId, delta) {
    const civic = state?.civic;
    if (!civic) return 0;
    const dJob = civic.d_job || 'unemployed';
    if (jobId === dJob) return 0;

    const job = civic[jobId];
    const pool = civic[dJob];
    if (!job || !pool) return 0;

    const step = Math.trunc(delta);
    if (step > 0) {
        const capRoom = job.max < 0 ? Infinity : Math.max(0, job.max - job.workers);
        const move = Math.min(step, pool.workers, capRoom);
        if (move <= 0) return 0;
        pool.workers -= move;
        job.workers += move;
        return move;
    }
    if (step < 0) {
        const move = Math.min(-step, job.workers);
        if (move <= 0) return 0;
        job.workers -= move;
        pool.workers += move;
        return -move;
    }
    return 0;
}

/**
 * Assigns `delta` craftsmen to a specific crafting recipe (`Plywood`, `Brick`, `Wrought_Iron`).
 */
export function assignCraftsman(state, recipeId, delta) {
    const craftsman = state?.civic?.craftsman;
    if (!craftsman || !CRAFT_RECIPE_MAP[recipeId]) return 0;
    if (recipeId === 'Plywood' && hasTrait(state, 'kindling_kindred')) return 0;

    const assigned = craftsman.assigned || (craftsman.assigned = {});
    const totalAssigned = Object.values(assigned).reduce((sum, n) => sum + n, 0);
    const step = Math.trunc(delta);

    if (step > 0) {
        const free = Math.max(0, craftsman.workers - totalAssigned);
        const move = Math.min(step, free);
        if (move <= 0) return 0;
        assigned[recipeId] = (assigned[recipeId] || 0) + move;
        return move;
    }
    if (step < 0) {
        const current = assigned[recipeId] || 0;
        const move = Math.min(-step, current);
        if (move <= 0) return 0;
        assigned[recipeId] = current - move;
        return -move;
    }
    return 0;
}

/**
 * Sets `state.civic.d_job` to a valid default job ID.
 */
export function setDefaultJob(state, jobId) {
    const def = JOB_MAP[jobId];
    if (!def || !def.canBeDefault || !state?.civic?.[jobId]) return false;
    state.civic.d_job = jobId;
    return true;
}

function getHungerMultiplier(state) {
    if (state?.city?.fed !== false) return 1;
    let mult = 0.5;
    if (hasTrait(state, 'angry')) {
        mult -= getTraitVars(state, 'angry')[0] / 100;
    }
    if (hasTrait(state, 'malnutrition')) {
        mult += (1 - mult) * (getTraitVars(state, 'malnutrition')[0] / 100);
    }
    return Math.max(0.1, mult);
}

function removeOneWorkerOnStarve(state) {
    const civic = state?.civic;
    if (!civic) return;
    const dJob = civic.d_job || 'unemployed';
    if (civic[dJob]?.workers > 0) {
        civic[dJob].workers -= 1;
        return;
    }
    for (const { id } of JOB_DEFS) {
        if (civic[id]?.workers > 0) {
            civic[id].workers -= 1;
            return;
        }
    }
}

/**
 * Runs one fastLoop economy tick (`dtSec` seconds): job yields, food upkeep, starvation,
 * cement conversion, craftsman auto-crafting, and `res.diff` per-second rates.
 */
export function tickPlanetaryEconomyFast(state, dtSec = 0.25, rng = Math.random) {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return;

    const city = state.city || (state.city = {});
    const civic = state.civic || {};
    const tech = state.tech || {};
    const resource = state.resource || {};
    const stats = state.stats || (state.stats = {});

    const diff = {};
    for (const r of RAW_RESOURCES) diff[r.id] = 0;
    for (const r of CRAFTED_RESOURCES) diff[r.id] = 0;

    const globalMult = getGlobalProductionMultiplier(state);
    const seasonMods = getSeasonModifiers(state);
    const prevHungerMult = getHungerMultiplier(state);

    // 1. Food generation & citizen upkeep
    let foodGenPerSec = 0;
    const farmers = civic.farmer?.workers ?? 0;
    if (farmers > 0 && !hasTrait(state, 'carnivore')) {
        const farmSlots = jobScale(state, buildingCount(state, 'farm'));
        const assignedFarms = Math.min(farmers, farmSlots);
        const excessFarms = Math.max(0, farmers - farmSlots);
        const farmImpact = 0.82 + ((tech.agriculture ?? 0) >= 2 ? 1.15 : 0.65);
        const farmerBase = assignedFarms * farmImpact + excessFarms * 0.82;
        const hoeMult = 1 + (tech.hoe ?? 0) / 3;
        const millMult =
            1 + buildingCount(state, 'mill') * ((tech.agriculture ?? 0) >= 5 ? 0.05 : 0.03);
        const biomeMult = city.biome === 'grassland' ? 1.1 : 1;
        foodGenPerSec +=
            farmerBase *
            hoeMult *
            biomeMult *
            seasonMods.foodMultiplier *
            millMult *
            getJobTraitMultiplier(state, 'farmer') *
            prevHungerMult *
            globalMult;
    }

    const citizens = resource[species]?.amount ?? 0;
    const soldiers = civic.garrison?.workers ?? 0;
    const unemployed = civic.unemployed?.workers ?? 0;
    const hunters = civic.hunter?.workers ?? 0;
    const weaponMult = Math.max(
        1,
        (tech.military ?? 0) >= 5 ? tech.military - 1 : (tech.military ?? 1)
    );
    if (hunters > 0 && hasTrait(state, 'carnivore')) {
        const lodgeMult = 1 + buildingCount(state, 'lodge') / 20;
        const hunterFoodRate =
            workerScale(state, hunters, 'hunter') *
            getJobTraitMultiplier(state, 'hunter') *
            weaponMult *
            2 *
            lodgeMult *
            prevHungerMult *
            globalMult;
        foodGenPerSec += hunterFoodRate;
    }

    const halfRations = unemployed + workerScale(state, hunters, 'hunter');
    const effectiveEaters = Math.max(0, citizens + soldiers - halfRations * 0.5);
    const foodConsumePerSec = effectiveEaters * getCitizenFoodUpkeepPerSec(state);

    const netFoodPerSec = foodGenPerSec - foodConsumePerSec;
    const compostCount = buildingCount(state, 'compost');
    let compostFoodPerSec = 0;
    if (compostCount > 0 && hasTrait(state, 'detritivore')) {
        compostFoodPerSec =
            compostCount *
            (1.2 + 0.8 * (tech.compost ?? 0)) *
            seasonMods.foodMultiplier *
            prevHungerMult *
            globalMult;
        const compostLumberDrain = compostCount * 0.5;
        modPlanetaryRes(state, 'Lumber', -(compostLumberDrain * dtSec));
        diff.Lumber -= compostLumberDrain;
    }

    const totalNetFoodPerSec = netFoodPerSec + compostFoodPerSec;
    const foodDelta = totalNetFoodPerSec * dtSec;
    if (foodDelta < 0 && (resource.Food?.amount ?? 0) + foodDelta < 0) {
        if (resource.Food) resource.Food.amount = 0;
        city.fed = false;

        let threshold = 1.25;
        if (hasTrait(state, 'slow_digestion')) threshold += getTraitVars(state, 'slow_digestion')[0];
        if (hasTrait(state, 'atrophy')) threshold -= getTraitVars(state, 'atrophy')[0];
        if (citizens > 0 && foodGenPerSec + compostFoodPerSec < foodConsumePerSec / threshold && Math.floor(rng() * 10) === 0) {
            resource[species].amount = Math.max(0, citizens - 1);
            removeOneWorkerOnStarve(state);
            stats.starved = (stats.starved || 0) + 1;
        }
    } else {
        modPlanetaryRes(state, 'Food', foodDelta);
        city.fed = true;
    }
    diff.Food += totalNetFoodPerSec;

    const hungerMult = getHungerMultiplier(state);

    // 1b. Hunter Furs
    if (hunters > 0 && resource.Furs?.display) {
        let furRate =
            workerScale(state, hunters, 'hunter') *
            getJobTraitMultiplier(state, 'hunter') *
            (weaponMult / 20);
        if (city.biome === 'oceanic' || city.biome === 'tundra') {
            furRate *= 1.5;
        }
        furRate *= hungerMult * globalMult;
        modPlanetaryRes(state, 'Furs', furRate * dtSec);
        diff.Furs += furRate;
    }

    // 1c. Tax & Banker Money
    const bankers = civic.banker?.workers ?? 0;
    if ((tech.currency ?? 0) >= 1 || bankers > 0) {
        const activeCitizens = Math.max(0, citizens + soldiers - unemployed);
        let incomeBase = highPopAdjust(state, activeCitizens) * 0.4;
        if (hasTrait(state, 'greedy')) {
            incomeBase *= 1 - getTraitVars(state, 'greedy')[0] / 100;
        }
        if (city.fed !== false && bankers > 0 && (tech.banking ?? 0) >= 2) {
            let impact = workerScale(state, civic.banker?.impact ?? 0.1, 'banker');
            if (hasTrait(state, 'truthful')) {
                impact *= 1 - getTraitVars(state, 'truthful')[0] / 100;
            }
            if (hasTrait(state, 'high_pop')) {
                impact = highPopAdjust(state, impact);
            }
            incomeBase *= 1 + bankers * impact;
        }
        const taxRate = civic.taxes?.tax_rate ?? 20;
        const moneyRate = incomeBase * (taxRate / 20) * hungerMult * globalMult;
        if (moneyRate > 0) {
            modPlanetaryRes(state, 'Money', moneyRate * dtSec);
            diff.Money += moneyRate;
        }
    }

    // 2. Lumberjack
    const lumberjacks = civic.lumberjack?.workers ?? 0;
    if (lumberjacks > 0 && !hasTrait(state, 'kindling_kindred')) {
        const axeBonus = (tech.axe ?? 0) > 1 ? 1 + (tech.axe - 1) * 0.35 : 1;
        const yardBonus = 1 + buildingCount(state, 'lumber_yard') * 0.02;
        const sawmillBonus =
            1 + buildingCount(state, 'sawmill') * ((tech.saw ?? 0) >= 2 ? 0.08 : 0.05);
        const rate =
            workerScale(state, lumberjacks, 'lumberjack') *
            1 *
            axeBonus *
            yardBonus *
            sawmillBonus *
            getJobTraitMultiplier(state, 'lumberjack') *
            hungerMult *
            globalMult;
        modPlanetaryRes(state, 'Lumber', rate * dtSec);
        diff.Lumber += rate;
    }

    // Gnawer lumber upkeep
    if (hasTrait(state, 'gnawer') && citizens > 0 && !hasTrait(state, 'kindling_kindred')) {
        const gnawRate = citizens * getTraitVars(state, 'gnawer')[0];
        modPlanetaryRes(state, 'Lumber', -(gnawRate * dtSec));
        diff.Lumber -= gnawRate;
    }

    // 3. Quarry worker & Sappy Amber
    const quarryWorkers = civic.quarry_worker?.workers ?? 0;
    if (quarryWorkers > 0) {
        const hammerBonus = 1 + (tech.hammer ?? 0) * 0.4;
        const explosivesBonus = (tech.explosives ?? 0) >= 2 ? 1 + tech.explosives * 0.25 : 1;
        const quarryBonus = 1 + buildingCount(state, 'rock_quarry') * 0.02;
        const rate =
            workerScale(state, quarryWorkers, 'quarry_worker') *
            1 *
            hammerBonus *
            explosivesBonus *
            quarryBonus *
            getJobTraitMultiplier(state, 'quarry_worker') *
            hungerMult *
            globalMult;
        modPlanetaryRes(state, 'Stone', rate * dtSec);
        diff.Stone += rate;
    }
    if (hasTrait(state, 'sappy')) {
        const amberRate = buildingCount(state, 'basic_housing') * 2.5 * hungerMult * globalMult;
        if (amberRate > 0) {
            modPlanetaryRes(state, 'Stone', amberRate * dtSec);
            diff.Stone += amberRate;
        }
    }

    // 4. Miner (Copper & Iron)
    const miners = civic.miner?.workers ?? 0;
    if (miners > 0) {
        const pickBonus = 1 + (tech.pickaxe ?? 0) * 0.15;
        const explosivesBonus = (tech.explosives ?? 0) >= 2 ? 0.95 + tech.explosives * 0.15 : 1;
        const minerBase =
            miners *
            1 *
            pickBonus *
            explosivesBonus *
            getJobTraitMultiplier(state, 'miner') *
            hungerMult *
            globalMult;
        const copperRate = minerBase * (1 / 7) * (tech.copper ? 1.2 : 1);
        modPlanetaryRes(state, 'Copper', copperRate * dtSec);
        diff.Copper += copperRate;

        if (resource.Iron?.display || (tech.mining ?? 0) >= 3) {
            const ironRate = minerBase * (1 / 4);
            modPlanetaryRes(state, 'Iron', ironRate * dtSec);
            diff.Iron += ironRate;
        }
    }

    // 5. Coal Miner
    const coalMiners = civic.coal_miner?.workers ?? 0;
    if (coalMiners > 0) {
        const pickBonus = 1 + (tech.pickaxe ?? 0) * 0.12;
        const explosivesBonus = (tech.explosives ?? 0) >= 2 ? 0.95 + tech.explosives * 0.15 : 1;
        const coalRate =
            coalMiners *
            0.2 *
            pickBonus *
            explosivesBonus *
            getJobTraitMultiplier(state, 'coal_miner') *
            hungerMult *
            globalMult;
        modPlanetaryRes(state, 'Coal', coalRate * dtSec);
        diff.Coal += coalRate;
    }

    // 6. Cement Worker (Stone -> Cement)
    const cementWorkers = civic.cement_worker?.workers ?? 0;
    if (cementWorkers > 0 && !hasTrait(state, 'flier')) {
        const stonePerWorker = hasTrait(state, 'high_pop') ? 3 / 4 : 3;
        const stoneAvail = resource.Stone?.amount ?? 0;
        const activeWorkers = Math.min(
            cementWorkers,
            Math.floor(stoneAvail / (stonePerWorker * dtSec))
        );
        if (activeWorkers > 0) {
            const stoneUsedPerSec = activeWorkers * stonePerWorker;
            modPlanetaryRes(state, 'Stone', -(stoneUsedPerSec * dtSec));
            diff.Stone -= stoneUsedPerSec;

            const cementTechMult =
                (tech.cement ?? 0) >= 4 ? ((tech.cement ?? 0) >= 7 ? 1.45 : 1.2) : 1;
            const cementRate =
                activeWorkers *
                0.4 *
                cementTechMult *
                getJobTraitMultiplier(state, 'cement_worker') *
                hungerMult *
                globalMult;
            modPlanetaryRes(state, 'Cement', cementRate * dtSec);
            diff.Cement += cementRate;
        }
    }

    // 7. Professor & Scientist (Knowledge) + Sundial base Knowledge
    let knowledgeRate = 0;
    if ((tech.primitive ?? 0) >= 3 && resource.Knowledge?.display) {
        knowledgeRate += 1 * hungerMult * globalMult;
    }
    const professors = civic.professor?.workers ?? 0;
    if (professors > 0) {
        const profImpact = 0.5 + (hasTrait(state, 'studious') ? getTraitVars(state, 'studious')[0] : 0);
        knowledgeRate +=
            professors *
            profImpact *
            getJobTraitMultiplier(state, 'professor') *
            hungerMult *
            globalMult;
    }

    const scientists = civic.scientist?.workers ?? 0;
    if (scientists > 0) {
        const wardenBonus =
            (tech.science ?? 0) >= 6 && buildingCount(state, 'wardenclyffe') > 0
                ? 1 + professors * buildingCount(state, 'wardenclyffe') * 0.01
                : 1;
        knowledgeRate +=
            scientists *
            1 *
            wardenBonus *
            getJobTraitMultiplier(state, 'scientist') *
            hungerMult *
            globalMult;
    }

    if ((state.race?.inspired || 0) > 0) {
        knowledgeRate *= 2;
    }
    if (knowledgeRate > 0) {
        modPlanetaryRes(state, 'Knowledge', knowledgeRate * dtSec);
        diff.Knowledge += knowledgeRate;
    }

    // 8. Craftsman auto-crafting
    const assignedCrafts = civic.craftsman?.assigned || {};
    for (const recipe of CRAFT_RECIPES) {
        if (recipe.disabledIfTrait && hasTrait(state, recipe.disabledIfTrait)) continue;
        const count = assignedCrafts[recipe.id] ?? 0;
        if (count <= 0) continue;

        const inputRes = getCraftInputRes(state, recipe.id);
        const cost = getCraftCost(state, recipe.id, false);
        const inputAvail = resource[inputRes]?.amount ?? 0;
        const num = workerScale(state, count, 'craftsman');
        const volume = Math.min(num, Math.floor(inputAvail / ((cost * dtSec) / 140)));
        if (volume <= 0) continue;

        const consumePerSec = (volume * cost) / 140;
        modPlanetaryRes(state, inputRes, -(consumePerSec * dtSec));
        diff[inputRes] -= consumePerSec;

        const craftRatio = getCraftingRatio(state, recipe.id);
        const prodPerSec = (craftRatio * highPopAdjust(state, volume)) / 140;
        modPlanetaryRes(state, recipe.id, prodPerSec * dtSec);
        diff[recipe.id] += prodPerSec;
    }

    for (const [resId, rate] of Object.entries(diff)) {
        if (resource[resId]) {
            resource[resId].diff = rate;
        }
    }
}

/**
 * Runs one longLoop population growth tick into `state.civic.d_job`.
 */
export function tickPlanetaryPopulationLong(state, rng = Math.random) {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return false;

    const popRes = state.resource?.[species];
    if (!popRes || popRes.amount >= popRes.max) return false;

    const civic = state.civic || {};
    const dJob = civic.d_job || (hasTrait(state, 'carnivore') ? 'hunter' : 'unemployed');

    if ((civic.homeless ?? 0) > 0) {
        const missing = Math.min(civic.homeless, popRes.max - popRes.amount);
        popRes.amount += missing;
        civic.homeless -= missing;
        if (civic[dJob]) civic[dJob].workers += missing;
        return true;
    }

    if (state.city?.fed === false || (state.resource?.Food?.amount ?? 0) <= 0) {
        return false;
    }
    if (hasTrait(state, 'spongy') && (state.city?.calendar?.weather ?? 2) === 0) {
        return false;
    }

    let lowerBound = state.tech?.reproduction ?? 0;
    let upperBound = popRes.amount;

    if (hasTrait(state, 'fast_growth')) {
        const [scale, add] = getTraitVars(state, 'fast_growth');
        lowerBound = lowerBound * scale + add;
    }
    if (hasTrait(state, 'high_pop')) {
        const [popDiv, , lbScale] = getTraitVars(state, 'high_pop');
        lowerBound *= lbScale;
        upperBound /= popDiv;
    }
    if (hasTrait(state, 'slow')) {
        upperBound *= 1 + getTraitVars(state, 'slow')[0] / 100;
    }
    if (hasTrait(state, 'hyper')) {
        upperBound *= 1 - getTraitVars(state, 'hyper')[0] / 100;
    }

    const roll = Math.floor(rng() * (Math.floor(upperBound) + 1));
    if (roll <= lowerBound) {
        popRes.amount += 1;
        if (civic[dJob]) civic[dJob].workers += 1;
        return true;
    }
    return false;
}
