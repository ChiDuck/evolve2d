import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/audio/audioFx.js', () => ({
    AudioFX: {
        enabled: false,
        playPickup: vi.fn(),
        playBuild: vi.fn(),
        playEvolve: vi.fn(),
    },
}));

import { createFreshState, initPlanetaryState, replaceState, state, subscribeState } from '../src/core/state.js';
import {
    cmdAssignCraftsman,
    cmdAssignJob,
    cmdCraftResource,
    cmdGatherResource,
    cmdSetDefaultJob,
} from '../src/actions/planetary.js';
import { RAW_RESOURCES, CRAFTED_RESOURCES } from '../src/data/resources.js';
import { JOB_DEFS } from '../src/data/jobs.js';
import { CRAFT_RECIPES } from '../src/data/recipes.js';
import {
    assignCraftsman,
    assignJob,
    craftResourceCanonical,
    gatherResourceCanonical,
    isManualGatherAllowed,
    recalculatePlanetaryCapsAndMorale,
    setDefaultJob,
    tickPlanetaryEconomyFast,
    tickPlanetaryPopulationLong,
} from '../src/systems/planetaryEconomy.js';

function makePlanetaryState(species = 'human') {
    const state = createFreshState(1000);
    state.race.species = species;
    initPlanetaryState(state);
    state.resource.Food.display = true;
    state.resource.Stone.display = true;
    return state;
}

describe('Planetary Economy — Data & Manual Gathering', () => {
    it('defines canonical M1.1 raw & crafted resources, jobs, and recipes', () => {
        expect(RAW_RESOURCES.map((r) => r.id)).toEqual([
            'Money',
            'Knowledge',
            'Food',
            'Lumber',
            'Stone',
            'Furs',
            'Copper',
            'Iron',
            'Cement',
            'Coal',
        ]);
        expect(CRAFTED_RESOURCES.map((r) => r.id)).toEqual([
            'Plywood',
            'Brick',
            'Wrought_Iron',
        ]);
        expect(JOB_DEFS.map((j) => j.id)).toContain('craftsman');
        expect(JOB_DEFS.length).toBe(14);
        expect(CRAFT_RECIPES.map((c) => c.id)).toEqual(['Plywood', 'Brick', 'Wrought_Iron']);
    });

    it('gathers Food/Lumber/Stone with count=1 and count=3..7, respecting strong and kindling_kindred', () => {
        const human = makePlanetaryState('human');
        expect(isManualGatherAllowed(human, 'Lumber')).toBe(true);
        expect(gatherResourceCanonical(human, 'Lumber', 1)).toBe(1);
        expect(gatherResourceCanonical(human, 'Food', 5)).toBe(5);
        expect(human.resource.Food.amount).toBe(5);

        // Giant (strong) gets 4x per click
        const ogre = makePlanetaryState('ogre');
        ogre.race.strong = 1;
        expect(gatherResourceCanonical(ogre, 'Stone', 3)).toBe(12);
        expect(ogre.resource.Stone.amount).toBe(12);

        // Ent (kindling_kindred) cannot gather Lumber, but can gather Stone
        const ent = makePlanetaryState('entish');
        ent.race.kindling_kindred = 1;
        expect(isManualGatherAllowed(ent, 'Lumber')).toBe(false);
        expect(gatherResourceCanonical(ent, 'Lumber', 5)).toBe(0);
        expect(isManualGatherAllowed(ent, 'Stone')).toBe(true);
        expect(gatherResourceCanonical(ent, 'Stone', 4)).toBe(4);
    });
});

describe('Planetary Economy — Storage Caps & Morale (midLoop)', () => {
    it('recalculates storage caps with shed, storage tech, and pack_rat', () => {
        const kobold = makePlanetaryState('kobold');
        kobold.race.pack_rat = 1;
        kobold.tech.storage = 2; // (2-1)*1.25 + 1 = 2.25
        kobold.city.shed = { count: 2 };
        kobold.city.silo = { count: 1 };

        recalculatePlanetaryCapsAndMorale(kobold);

        // Food: 250 + 1*500 = 750
        expect(kobold.resource.Food.max).toBe(750);
        // Lumber: 200 + 2 * 300 * 2.25 * 1.05 = 200 + 1417.5 = 1617.5 (or rounded: 1618)
        expect(kobold.resource.Lumber.max).toBeCloseTo(1617.5, 0);
        // Coal: 50 + 2 * 75 * 2.25 * 1.05 = 50 + 354.375
        expect(kobold.resource.Coal.max).toBeCloseTo(404.375, 0);
    });

    it('recalculates morale with weather, entertainers, unemployment, and traits clamped to [min, cap]', () => {
        const human = makePlanetaryState('human');
        human.city.calendar = { day: 10, year: 1, season: 0, weather: 2, temp: 1, wind: 0, moon: 0, orbit: 365 };
        // Spring (year > 0): +5, Sunny moderate calm: +2
        human.civic.unemployed.workers = 3; // -3
        human.civic.entertainer.workers = 2; // +2 (tech.theatre defaults to 1)
        human.city.amphitheatre = { count: 2 }; // cap = 127

        recalculatePlanetaryCapsAndMorale(human);
        expect(human.city.morale.cap).toBe(127);
        // 100 + 5 + 2 - 3 + 2 = 106
        expect(human.city.morale.current).toBe(106);

        // Gecko (optimistic): +10 morale, min morale 60
        const gecko = makePlanetaryState('gecko');
        gecko.race.optimistic = 1;
        gecko.city.calendar = { day: 10, year: 0, season: 3, weather: 0, temp: 1, wind: 1, moon: 0, orbit: 365 };
        // Winter (-5) + Thunderstorm (-5) + optimistic (+10) - 80 unemployed => clamped to 60
        gecko.civic.unemployed.workers = 80;
        recalculatePlanetaryCapsAndMorale(gecko);
        expect(gecko.city.morale.current).toBe(60);

        // Insectoid (high_pop): unemployed penalty divided by 4
        const antid = makePlanetaryState('antid');
        antid.race.high_pop = 1;
        antid.civic.unemployed.workers = 8; // -2
        recalculatePlanetaryCapsAndMorale(antid);
        expect(antid.city.morale.unemployed).toBe(-2);
    });
});

describe('Planetary Economy — Manual Crafting & Job Allocation', () => {
    it('crafts Plywood, Brick, and Wrought_Iron respecting wasteful, flier, and kindling_kindred', () => {
        // Human has wasteful (+10% craft cost): Plywood costs 110 Lumber
        const human = makePlanetaryState('human');
        human.race.wasteful = 1;
        human.resource.Lumber.amount = 220;
        expect(craftResourceCanonical(human, 'Plywood', 3)).toBe(2);
        expect(human.resource.Lumber.amount).toBe(0);
        expect(human.resource.Plywood.amount).toBe(2);

        // Avian (flier) uses Stone (60) instead of Cement (40) for Brick
        const arraak = makePlanetaryState('arraak');
        arraak.race.flier = 1;
        arraak.resource.Stone.amount = 130;
        expect(craftResourceCanonical(arraak, 'Brick', 5)).toBe(2);
        expect(arraak.resource.Stone.amount).toBe(10);
        expect(arraak.resource.Brick.amount).toBe(2);

        // Ent (kindling_kindred) cannot craft Plywood
        const ent = makePlanetaryState('entish');
        ent.race.kindling_kindred = 1;
        ent.resource.Lumber.amount = 200;
        expect(craftResourceCanonical(ent, 'Plywood', 1)).toBe(0);
    });

    it('assigns jobs from d_job pool, assigns craftsmen to recipes, and updates d_job', () => {
        const human = makePlanetaryState('human');
        human.resource.human.max = 10;
        human.resource.human.amount = 5;
        human.civic.unemployed.workers = 5;
        human.civic.craftsman.max = 2;

        expect(assignJob(human, 'lumberjack', 2)).toBe(2);
        expect(human.civic.lumberjack.workers).toBe(2);
        expect(human.civic.unemployed.workers).toBe(3);

        expect(assignJob(human, 'craftsman', 3)).toBe(2); // capped at max 2
        expect(human.civic.craftsman.workers).toBe(2);
        expect(human.civic.unemployed.workers).toBe(1);

        expect(assignCraftsman(human, 'Plywood', 1)).toBe(1);
        expect(assignCraftsman(human, 'Brick', 2)).toBe(1); // only 1 free craftsman left
        expect(human.civic.craftsman.assigned.Plywood).toBe(1);
        expect(human.civic.craftsman.assigned.Brick).toBe(1);

        expect(assignCraftsman(human, 'Brick', -1)).toBe(-1);
        expect(assignJob(human, 'lumberjack', -1)).toBe(-1);
        expect(human.civic.unemployed.workers).toBe(2);

        expect(setDefaultJob(human, 'farmer')).toBe(true);
        expect(human.civic.d_job).toBe('farmer');
        expect(setDefaultJob(human, 'miner')).toBe(false);
    });
});

describe('Planetary Economy — fastLoop Production, Upkeep, Starvation & Auto-Crafting', () => {
    it('computes job yields scaled by morale, seasons, and traits, plus res.diff rates', () => {
        const human = makePlanetaryState('human');
        human.city.calendar = { day: 1, year: 0, season: 0, weather: 2, temp: 1, wind: 0, moon: 0, orbit: 365 };
        // Sunny moderate calm => weatherMorale +2, foodMultiplier 1.1
        human.city.farm = { count: 1 };
        human.civic.farmer.workers = 2; // 1 in farm (0.82 + 0.65 = 1.47), 1 excess (0.82) => 2.29 * 1.1
        human.civic.lumberjack.workers = 2;
        human.civic.quarry_worker.workers = 1;
        human.civic.professor.workers = 1;
        human.resource.human.max = 6;
        human.resource.human.amount = 6;
        human.resource.Food.amount = 100;

        recalculatePlanetaryCapsAndMorale(human); // morale = 102 => globalMult = 1.01
        tickPlanetaryEconomyFast(human, 1);

        const globalMult = 1 + (102 - 100) / 200; // 1.01
        const expectedFoodGen = (1.47 + 0.82) * 1.1 * 1.1 * globalMult; // grassland 1.1 * sunny 1.1 * globalMult
        const expectedNetFood = expectedFoodGen - 6; // 6 employed citizens consume 6/s
        expect(human.resource.Food.diff).toBeCloseTo(expectedNetFood, 4);
        expect(human.resource.Lumber.diff).toBeCloseTo(2 * globalMult, 4);
        expect(human.resource.Stone.diff).toBeCloseTo(1 * globalMult, 4);
        expect(human.resource.Knowledge.diff).toBeCloseTo(0.5 * globalMult, 4);
    });

    it('applies half-rations to unemployed/hunters and hunger penalty + starvation on food depletion', () => {
        const human = makePlanetaryState('human');
        human.city.calendar = { day: 1, year: 0, season: 0, weather: 1, temp: 1, wind: 0, moon: 0, orbit: 365 }; // cloudy: 0 weather morale
        human.resource.human.max = 4;
        human.resource.human.amount = 4;
        human.civic.unemployed.workers = 2; // 2 * 0.5 = 1 food/s, -2 morale => 98 morale
        human.civic.lumberjack.workers = 2; // 2 * 1 = 2 food/s -> total 3 food/s
        human.resource.Food.amount = 1;

        recalculatePlanetaryCapsAndMorale(human);
        tickPlanetaryEconomyFast(human, 1, () => 0); // 1 - 3 < 0 => hits 0, fed = false, rng=0 triggers starvation

        expect(human.resource.Food.amount).toBe(0);
        expect(human.city.fed).toBe(false);
        expect(human.resource.human.amount).toBe(3); // 1 citizen starved
        expect(human.stats.starved).toBe(1);
        // Hunger halves lumberjack production (0.5) * morale(98/100 = 0.98)
        expect(human.resource.Lumber.diff).toBeCloseTo(2 * 0.5 * 0.98, 3);
    });

    it('converts Stone to Cement via cement_worker and auto-crafts via craftsman', () => {
        const shroomi = makePlanetaryState('shroomi'); // toxic (+30% cement), nyctophilia (-5 morale in sunny)
        shroomi.race.toxic = 1;
        shroomi.resource.Stone.amount = 50;
        shroomi.resource.Iron.amount = 100;
        shroomi.civic.cement_worker.workers = 2;
        shroomi.city.foundry = { count: 1 };
        shroomi.civic.craftsman.workers = 2;
        shroomi.civic.craftsman.assigned.Wrought_Iron = 2;

        recalculatePlanetaryCapsAndMorale(shroomi);
        tickPlanetaryEconomyFast(shroomi, 1);

        // 2 cement workers consume 6 Stone/s, produce 2 * 0.4 * 1.3 * 0.95 (nyctophilia sunny morale) = 0.988 Cement/s
        expect(shroomi.resource.Stone.amount).toBeCloseTo(44, 4);
        expect(shroomi.resource.Cement.amount).toBeCloseTo(0.988, 3);
        // 2 craftsmen auto-craft Wrought_Iron: consume 2 * 80 / 140 Iron, produce 2 * 1.03 * 0.95 / 140
        expect(shroomi.resource.Iron.amount).toBeLessThan(100);
        expect(shroomi.resource.Wrought_Iron.amount).toBeGreaterThan(0);
    });

    it('grows population in longLoop respecting fast_growth, high_pop, spongy, and species overrides', () => {
        const mantis = makePlanetaryState('mantis'); // insectoid: high_pop, fast_growth
        mantis.race.high_pop = 1;
        mantis.race.fast_growth = 1;
        mantis.resource.mantis.max = 20;
        mantis.resource.mantis.amount = 4;
        mantis.resource.Food.amount = 50;
        mantis.city.fed = true;

        expect(tickPlanetaryPopulationLong(mantis, () => 0)).toBe(true);
        expect(mantis.resource.mantis.amount).toBe(5);
        expect(mantis.civic.unemployed.workers).toBe(1);

        // Fungi (spongy) blocks growth in rain (weather === 0)
        const sporgar = makePlanetaryState('sporgar');
        sporgar.race.spongy = 1;
        sporgar.resource.sporgar.max = 10;
        sporgar.resource.sporgar.amount = 2;
        sporgar.resource.Food.amount = 50;
        sporgar.city.fed = true;
        sporgar.city.calendar.weather = 0;

        expect(tickPlanetaryPopulationLong(sporgar, () => 0)).toBe(false);
        expect(sporgar.resource.sporgar.amount).toBe(2);

        // Carnivore defaults d_job to hunter; Plant (sappy) gets Amber from basic_housing
        const cath = createFreshState(1000);
        cath.race.species = 'cath';
        cath.race.carnivore = 1;
        initPlanetaryState(cath);
        expect(cath.civic.d_job).toBe('hunter');

        const ent = makePlanetaryState('entish');
        ent.race.sappy = 1;
        ent.city.basic_housing = { count: 2 };
        tickPlanetaryEconomyFast(ent, 1);
        expect(ent.resource.Stone.amount).toBeCloseTo(5, 4); // 2 * 2.5 Amber/s
    });

    it('produces Food and Furs from hunters for carnivore species with lodge scaling', () => {
        const cath = makePlanetaryState('cath');
        cath.race.carnivore = 1;
        cath.resource.cath.max = 10;
        cath.resource.cath.amount = 2;
        cath.civic.hunter.workers = 2;
        cath.city.lodge = { count: 2 }; // +10% food
        cath.resource.Furs.display = true;

        tickPlanetaryEconomyFast(cath, 1);

        // 2 hunters * 2 (carnivore) * 1.1 (2 lodges) = 4.4 Food/s
        // Food upkeep: (2 citizens - 2*0.5 halfRations) * 1 = 1 Food/s => net +3.4 Food/s
        expect(cath.resource.Food.diff).toBeCloseTo(3.4, 4);
        expect(cath.resource.Food.amount).toBeCloseTo(3.4, 4);

        // Furs: 2 hunters / 20 = 0.1 Furs/s
        expect(cath.resource.Furs.diff).toBeCloseTo(0.1, 4);
        expect(cath.resource.Furs.amount).toBeCloseTo(0.1, 4);
    });

    it('produces Money from currency tax base and banker interest scaling', () => {
        const human = makePlanetaryState('human');
        human.tech.currency = 1;
        human.tech.banking = 2;
        human.city.fed = true;
        human.resource.Food.amount = 100;
        human.city.bank = { count: 2 };
        human.resource.human.max = 10;
        human.resource.human.amount = 5;
        human.civic.banker.workers = 2;

        tickPlanetaryEconomyFast(human, 1);

        // Base: 5 working citizens * 0.4 = 2.0/s; banker multiplier: 1 + 2 * 0.1 = 1.2 => 2.4/s
        expect(human.resource.Money.diff).toBeCloseTo(2.4, 4);
        expect(human.resource.Money.amount).toBeCloseTo(2.4, 4);
    });

    it('applies 2x Knowledge multiplier when inspired and morale boost when motivated', () => {
        const human = makePlanetaryState('human');
        human.tech.primitive = 3;
        human.resource.Knowledge.display = true;
        human.civic.professor.workers = 1; // 0.5/s + sundial 1.0/s = 1.5/s
        human.race.inspired = 300;

        tickPlanetaryEconomyFast(human, 1);
        expect(human.resource.Knowledge.diff).toBeCloseTo(3.0, 4);
        expect(human.resource.Knowledge.amount).toBeCloseTo(3.0, 4);

        human.city.calendar = { day: 10, year: 0, season: 0, weather: 2, temp: 1, wind: 0, moon: 0, orbit: 365 };
        // year 0 spring (+0), sunny moderate calm (+2) => base 102 without motivated
        recalculatePlanetaryCapsAndMorale(human);
        const baselineMorale = human.city.morale.current;

        human.race.motivated = 300; // ceil(300^0.4) = +10
        recalculatePlanetaryCapsAndMorale(human);
        expect(human.city.morale.current).toBe(baselineMorale + 10);
    });
});

describe('Planetary Actions — Command Wrappers', () => {
    it('executes gather, craft, job assignment, and default job commands with state notification', () => {
        const fresh = makePlanetaryState('human');
        fresh.settings.sound = false;
        fresh.resource.human.max = 5;
        fresh.resource.human.amount = 3;
        fresh.civic.unemployed.workers = 3;
        fresh.civic.craftsman.max = 1;
        replaceState(fresh);

        let notified = 0;
        const unsub = subscribeState(() => {
            notified += 1;
        });

        expect(cmdGatherResource('Lumber', 110)).toBe(110);
        expect(cmdCraftResource('Plywood', 1)).toBe(1);
        expect(cmdAssignJob('craftsman', 1)).toBe(1);
        expect(cmdAssignCraftsman('Plywood', 1)).toBe(1);
        expect(cmdSetDefaultJob('farmer')).toBe(true);

        expect(state.resource.Plywood.amount).toBe(1);
        expect(state.civic.craftsman.assigned.Plywood).toBe(1);
        expect(state.civic.d_job).toBe('farmer');
        expect(notified).toBe(5);
        unsub();
    });
});
