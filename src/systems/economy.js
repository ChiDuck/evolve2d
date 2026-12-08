import { state } from '../core/state.js';
import { WEATHERS } from '../data/calendar.js';
import { SPECIES_LIST } from '../data/species.js';

export function getPlasmidBonus() {
    // Each plasmid gives +3% permanent global production bonus (diminishing softly after 100)
    return 1 + (state.plasmids * 0.03);
}

export function getSpeciesMod(key) {
    if (!state.species || !SPECIES_LIST[state.species]) return 1;
    return SPECIES_LIST[state.species].bonus[key] || 1;
}

export function getBuildingCost(def) {
    const count = state.buildings[def.id] || 0;
    const out = {};
    for (const [k, v] of Object.entries(def.baseCost)) {
        out[k] = Math.ceil(v * Math.pow(def.scale, count));
    }
    return out;
}

export function canAfford(costObj) {
    for (const [k, v] of Object.entries(costObj)) {
        if ((state.res[k] || 0) < v) return false;
    }
    return true;
}

export function spendResources(costObj) {
    for (const [k, v] of Object.entries(costObj)) {
        state.res[k] = Math.max(0, (state.res[k] || 0) - v);
    }
}

export function recalculateEconomy() {
    const pBonus = getPlasmidBonus();

    if (state.phase === 1) {
        const mem = state.evo.membrane || 0;
        const org = state.evo.organelles || 0;
        const nuc = state.evo.nucleus || 0;
        const mito = state.evo.mitochondria || 0;
        const euk = state.evo.eukaryotic || 0;

        const mitoMult = 1 + mito * 0.4;
        const eukMult = euk ? 1.5 : 1.0;

        state.caps.rna = 100 + mem * 65 + (state.evo.multicellular ? 150 : 0);
        state.caps.dna = 80 + mem * 45 + nuc * 80 + (state.evo.multicellular ? 120 : 0);

        state.rates.rna = (org * 1.2) * mitoMult * eukMult * pBonus;
        state.rates.dna = (nuc * 0.85) * mitoMult * eukMult * pBonus;
        return;
    }

    // PHASE 2 ECONOMY
    const b = state.buildings;
    const sheds = b.shed || 0;
    const unis = b.university || 0;
    const housingCap = 2 + (b.basic_housing || 0) * 2 + (b.cottage || 0) * 4;
    state.maxPop = housingCap;

    // Power calculation
    const powerGen = (b.power_plant || 0) * 6;
    const powerUse = (b.uranium_mine || 0) * 2 + (b.missile_silo || 0) * 3;
    state.powerGen = powerGen;
    state.powerUse = powerUse;
    state.powerNet = powerGen - powerUse;
    const powerFactor = state.powerNet >= 0 ? 1.0 : 0.4;
    const poweredBonus = powerGen > 0 && state.powerNet >= 0 ? 1.2 : 1.0;

    // Morale calculation (Authentic to Evolve: Base + Theatre + Cottages + Weather + Species - Taxes)
    const weather = WEATHERS[state.weatherIdx] || WEATHERS[0];
    const taxPenalty = Math.max(0, (state.taxRate - 10) * 1.2);
    const taxBonus = state.taxRate < 10 ? (10 - state.taxRate) * 0.8 : 0;
    const speciesMorale = (state.species && SPECIES_LIST[state.species].bonus.moraleFlat) || 0;
    const rawMorale = 100
        + (b.amphitheatre || 0) * 10
        + (b.cottage || 0) * 2
        + weather.moraleMod
        + speciesMorale
        + taxBonus
        - taxPenalty;
    state.morale = Math.max(50, Math.min(160, Math.round(rawMorale)));
    const moraleMult = state.morale / 100;

    // Caps
    state.caps.food = 250 + sheds * 250;
    state.caps.lumber = 200 + sheds * 250;
    state.caps.stone = 200 + sheds * 250;
    state.caps.copper = 120 + sheds * 180;
    state.caps.iron = 120 + sheds * 180;
    state.caps.cement = 120 + sheds * 160;
    state.caps.steel = 120 + sheds * 160;
    state.caps.uranium = 30 + (b.uranium_mine || 0) * 30 + sheds * 20;
    state.caps.money = 1000 + sheds * 600 + (b.cottage || 0) * 400;
    state.caps.knowledge = 120 + unis * 180 + (state.tech.electricity ? 250 : 0) + (state.tech.nuclear ? 350 : 0);

    // Global multiplier
    const gMult = moraleMult * pBonus;

    // Food (weather & agriculture affect it; citizens consume 0.35 food/s)
    const agriMult = state.tech.agriculture ? 1.3 : 1.0;
    const foodProd = ((b.farm || 0) * 2.5 + (state.jobs.farmer || 0) * (1.6 + (b.farm || 0) * 0.25))
        * agriMult * weather.foodMod * getSpeciesMod('food') * gMult;
    const foodCons = state.population * 0.35;
    state.rates.food = foodProd - foodCons;

    // Lumber
    const lumberYardBonus = 1 + (b.lumber_yard || 0) * 0.15;
    state.rates.lumber = ((b.lumber_yard || 0) * 1.8 + (state.jobs.lumberjack || 0) * 1.1 * lumberYardBonus)
        * getSpeciesMod('lumber') * gMult;

    // Stone
    const quarryBonus = 1 + (b.rock_quarry || 0) * 0.15;
    state.rates.stone = ((b.rock_quarry || 0) * 1.5 + (state.jobs.quarry || 0) * 0.9 * quarryBonus)
        * getSpeciesMod('stone') * gMult;

    // Copper & Iron
    state.rates.copper = ((b.mine || 0) * 1.2 + (state.jobs.miner || 0) * 0.55)
        * getSpeciesMod('copper') * gMult * poweredBonus;
    state.rates.iron = ((b.mine || 0) * 1.0 + (state.jobs.miner || 0) * 0.45)
        * getSpeciesMod('iron') * gMult * poweredBonus;

    // Cement & Steel (from Smelter)
    const smelters = b.smelter || 0;
    state.rates.cement = smelters * 1.0 * gMult * poweredBonus;
    state.rates.steel = smelters * 0.8 * gMult * poweredBonus;

    // Uranium (needs power)
    state.rates.uranium = (b.uranium_mine || 0) * 0.45 * powerFactor * gMult;

    // Knowledge
    state.rates.knowledge = ((unis * 1.2) + (state.jobs.professor || 0) * 0.95 + (state.tech.writing ? 0.3 : 0.45))
        * getSpeciesMod('knowledge') * gMult * poweredBonus;

    // Money (Taxes)
    const taxBase = state.tech.currency ? (state.population * (state.taxRate / 100) * 5.2) : (state.population * 0.25);
    state.rates.money = taxBase * getSpeciesMod('money') * gMult;

    // Craftsman auto-crafting rates (tiny passive crafted yield without draining raw)
    const crafts = state.jobs.craftsman || 0;
    state.rates.plywood = crafts * 0.08 * gMult;
    state.rates.brick = crafts * 0.06 * gMult;
    state.rates.wrought = state.tech.mining ? crafts * 0.04 * gMult : 0;
}
