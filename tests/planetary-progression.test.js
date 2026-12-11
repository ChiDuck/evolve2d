import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/audio/audioFx.js', () => ({
    AudioFX: {
        enabled: false,
        playPickup: vi.fn(),
        playBuild: vi.fn(),
        playEvolve: vi.fn(),
    },
}));

import {
    createFreshState,
    initPlanetaryState,
    replaceState,
    state,
    subscribeState,
} from '../src/core/state.js';
import { cmdBuyBuilding, cmdResearchTech, cmdToggleBuilding } from '../src/actions/planetary.js';
import { M11_BUILDINGS, BUILDING_MAP } from '../src/data/buildings.js';
import { M11_TECHS, TECH_MAP } from '../src/data/tech.js';
import {
    buyBuilding,
    canAffordBuilding,
    computeSettlementTier,
    getBuildingCost,
    getVisibleBuildings,
    toggleBuilding,
} from '../src/systems/planetaryBuildings.js';
import {
    getCraftingRatio,
    recalculatePlanetaryCapsAndMorale,
    tickPlanetaryEconomyFast,
    tickPlanetaryPopulationLong,
} from '../src/systems/planetaryEconomy.js';
import {
    canAffordTech,
    getAvailableTechs,
    getResearchedTechs,
    getTechCost,
    researchTech,
} from '../src/systems/research.js';

function makePlanetaryState(species = 'human') {
    const s = createFreshState(1000);
    s.race.species = species;
    initPlanetaryState(s);
    s.resource.Food.display = true;
    s.resource.Stone.display = true;
    return s;
}

describe('Planetary Buildings — Definitions & Cost Creep', () => {
    it('defines all 22 canonical M1.1 buildings', () => {
        const expectedIds = [
            'basic_housing',
            'cottage',
            'shed',
            'storage_yard',
            'warehouse',
            'silo',
            'smokehouse',
            'lodge',
            'compost',
            'farm',
            'lumber_yard',
            'sawmill',
            'rock_quarry',
            'cement_plant',
            'mine',
            'coal_mine',
            'foundry',
            'library',
            'university',
            'wardenclyffe',
            'amphitheatre',
            'bank',
        ];
        expect(M11_BUILDINGS.map((b) => b.id)).toEqual(expectedIds);
        for (const id of expectedIds) {
            expect(BUILDING_MAP[id]).toBeDefined();
        }
    });

    it('computes canonical costMultiplier creep and free-threshold Money costs', () => {
        const human = makePlanetaryState('human');

        // basic_housing: Money 0 for first 5, then 20 @ 1.17; Lumber 10 @ 1.23
        expect(getBuildingCost(human, 'basic_housing')).toEqual({ Money: 0, Lumber: 10 });

        human.city.basic_housing = { count: 5 };
        expect(getBuildingCost(human, 'basic_housing')).toEqual({
            Money: Math.round(1.17 ** 5 * 20),
            Lumber: Math.round(1.23 ** 5 * 10),
        });
        expect(getBuildingCost(human, 'basic_housing', 2)).toEqual({
            Money: Math.round(1.17 ** 7 * 20),
            Lumber: Math.round(1.23 ** 7 * 10),
        });
    });

    it('applies trait cost creep adjustments (small, large, tunneler, solitary, pack_mentality) and global adjustCosts', () => {
        // small (-0.01 creep) & solitary (-0.02 basic_housing, +0.02 cottage)
        const goblin = makePlanetaryState('goblin');
        goblin.race.small = 1;
        goblin.race.solitary = 1;
        goblin.city.basic_housing = { count: 5 };
        // Lumber multiplier: 1.23 - 0.01 - 0.02 = 1.20
        expect(getBuildingCost(goblin, 'basic_housing').Lumber).toBe(Math.round(1.2 ** 5 * 10));

        // large (+0.005 creep) & pack_mentality (+0.03 basic_housing, -0.02 cottage)
        const wolven = makePlanetaryState('wolven');
        wolven.race.large = 1;
        wolven.race.pack_mentality = 1;
        wolven.city.cottage = { count: 2 };
        // Plywood multiplier: 1.25 + 0.005 - 0.02 = 1.235
        expect(getBuildingCost(wolven, 'cottage').Plywood).toBe(Math.round(1.235 ** 2 * 25));

        // tunneler (-0.01 on mine & coal_mine) + kobold's species small (-0.01)
        const kobold = makePlanetaryState('kobold');
        kobold.race.tunneler = 1;
        kobold.city.mine = { count: 3 };
        // Lumber multiplier: 1.38 - 0.01 (small) - 0.01 (tunneler) = 1.36
        expect(getBuildingCost(kobold, 'mine').Lumber).toBe(Math.round(1.36 ** 3 * 175));

        // kindling_kindred: basic_housing uses Stone instead of Lumber; other Lumber/Plywood removed with +5% on non-Structs
        const ent = makePlanetaryState('entish');
        ent.race.kindling_kindred = 1;
        expect(getBuildingCost(ent, 'basic_housing')).toEqual({ Money: 0, Stone: 10 });
        expect(getBuildingCost(ent, 'farm')).toEqual({ Money: 0, Stone: Math.round(10 * 1.05) });

        // flier: Stone -25%, Cement replaced by Stone
        const avian = makePlanetaryState('avian');
        avian.race.flier = 1;
        expect(getBuildingCost(avian, 'warehouse')).toEqual({
            Money: 400,
            Stone: Math.round(75 * 1.75 * 0.75),
            Sheet_Metal: 25,
        });
    });
});

describe('Planetary Buildings — Visibility, Purchase, Toggle & Settlement Tier', () => {
    it('filters visible buildings by tech reqs and species trait exclusions', () => {
        const human = makePlanetaryState('human');
        expect(getVisibleBuildings(human)).toEqual([]);

        human.tech.housing = 1;
        human.tech.axe = 1;
        human.tech.mining = 1;
        expect(getVisibleBuildings(human).map((b) => b.id)).toEqual([
            'basic_housing',
            'lumber_yard',
            'rock_quarry',
        ]);

        // kindling_kindred hides lumber_yard and sawmill
        const ent = makePlanetaryState('entish');
        ent.tech.axe = 1;
        ent.tech.saw = 1;
        ent.tech.housing = 1;
        expect(getVisibleBuildings(ent).map((b) => b.id)).toEqual(['basic_housing']);

        // sappy hides rock_quarry
        const dryad = makePlanetaryState('dryad');
        dryad.race.sappy = 1;
        dryad.tech.mining = 1;
        expect(getVisibleBuildings(dryad).map((b) => b.id)).toEqual([]);

        // flier hides cement_plant
        const avian = makePlanetaryState('avian');
        avian.race.flier = 1;
        avian.tech.cement = 1;
        expect(getVisibleBuildings(avian).map((b) => b.id)).toEqual([]);

        // lodge visible for carnivore (hunting >= 2) or detritivore (s_lodge)
        const mantis = makePlanetaryState('mantis');
        mantis.tech.housing = 1;
        mantis.tech.currency = 1;
        expect(getVisibleBuildings(mantis).map((b) => b.id)).toEqual(['basic_housing']);
        mantis.tech.hunting = 2;
        expect(getVisibleBuildings(mantis).map((b) => b.id)).toEqual([
            'basic_housing',
            'smokehouse',
            'lodge',
        ]);
    });

    it('buys buildings, deducts costs, updates caps/unlocks, and toggles powered buildings', () => {
        const human = makePlanetaryState('human');
        human.tech.housing = 1;
        human.tech.mining = 2;
        human.tech.foundry = 1;
        human.city.shed = { count: 2 };
        human.resource.Money.amount = 2000;
        human.resource.Lumber.amount = 200;
        human.resource.Stone.amount = 200;
        human.resource.Copper.max = 280;
        human.resource.Copper.amount = 260;

        expect(canAffordBuilding(human, 'basic_housing')).toBe(true);
        expect(buyBuilding(human, 'basic_housing')).toBe(true);
        expect(human.city.basic_housing.count).toBe(1);
        expect(human.resource.Lumber.amount).toBe(190);
        expect(human.resource.human.max).toBe(1);

        // Buying mine unlocks Copper display & miner job
        expect(buyBuilding(human, 'mine')).toBe(true);
        expect(human.resource.Copper.display).toBe(true);
        expect(human.civic.miner.max).toBe(1);
        expect(toggleBuilding(human, 'mine', 1)).toBe(true);
        expect(human.city.mine.on).toBe(1);
        expect(toggleBuilding(human, 'mine', -1)).toBe(true);
        expect(human.city.mine.on).toBe(0);
        expect(toggleBuilding(human, 'mine', -1)).toBe(false);

        // Buying foundry unlocks craftsman & crafted resources
        expect(buyBuilding(human, 'foundry')).toBe(true);
        expect(human.civic.craftsman.display).toBe(true);
        expect(human.civic.craftsman.max).toBe(1);

        // Unaffordable purchase returns false
        human.resource.Money.amount = 0;
        expect(buyBuilding(human, 'foundry')).toBe(false);
    });

    it('computes Settlement Tier from Camp (<=5) through City (>250)', () => {
        const human = makePlanetaryState('human');
        const check = (pop, expected) => {
            human.resource.human.amount = pop;
            expect(computeSettlementTier(human)).toEqual(expected);
        };

        check(0, { tierIndex: 1, id: 'camp', nameKey: 'tab_city1' });
        check(5, { tierIndex: 1, id: 'camp', nameKey: 'tab_city1' });
        check(6, { tierIndex: 2, id: 'hamlet', nameKey: 'tab_city2' });
        check(20, { tierIndex: 2, id: 'hamlet', nameKey: 'tab_city2' });
        check(21, { tierIndex: 3, id: 'village', nameKey: 'tab_city3' });
        check(75, { tierIndex: 3, id: 'village', nameKey: 'tab_city3' });
        check(76, { tierIndex: 4, id: 'town', nameKey: 'tab_city4' });
        check(250, { tierIndex: 4, id: 'town', nameKey: 'tab_city4' });
        check(251, { tierIndex: 5, id: 'city', nameKey: 'tab_city5' });
    });
});

describe('Planetary Tech Tree — 3-Era Unlock Chains & Research', () => {
    it('defines primitive -> civilized -> discovery techs and excludes industrialized era', () => {
        const eras = new Set(M11_TECHS.map((t) => t.era));
        expect(eras).toEqual(new Set(['primitive', 'civilized', 'discovery']));
        expect(TECH_MAP.industrialization).toBeUndefined();
        expect(TECH_MAP.club).toBeDefined();
        expect(TECH_MAP.sundial).toBeDefined();
        expect(TECH_MAP.master_craftsman).toBeDefined();
    });

    it('progresses through primitive era (club -> bone_tools/wooden_tools -> sundial) and applies trait filters/costs', () => {
        const human = makePlanetaryState('human');
        human.resource.Lumber.amount = 50;
        human.resource.Stone.amount = 50;
        human.resource.Food.amount = 50;

        // Starts with club
        expect(getAvailableTechs(human).map((t) => t.id)).toEqual(['club']);
        expect(researchTech(human, 'club')).toBe(true);
        expect(human.tech.primitive).toBe(1);
        expect(human.resource.Lumber.amount).toBe(45);

        // Next: bone_tools or wooden_tools
        expect(getAvailableTechs(human).map((t) => t.id)).toEqual(['bone_tools', 'wooden_tools']);
        expect(researchTech(human, 'wooden_tools')).toBe(true);
        expect(human.tech.primitive).toBe(2);

        // Next: sundial -> starts calendar.day = 1
        expect(getAvailableTechs(human).map((t) => t.id)).toEqual(['sundial']);
        expect(researchTech(human, 'sundial')).toBe(true);
        expect(human.tech.primitive).toBe(3);
        expect(human.city.calendar.day).toBe(1);
        expect(getResearchedTechs(human).map((t) => t.id)).toContain('sundial');

        // Civilized techs now available (housing, agriculture, mining, stone_axe)
        const availIds = getAvailableTechs(human).map((t) => t.id);
        expect(availIds).toContain('housing');
        expect(availIds).toContain('agriculture');
        expect(availIds).toContain('mining');
        expect(availIds).toContain('stone_axe');

        // kindling_kindred uses Stone: 5 on club and hides stone_axe
        const ent = makePlanetaryState('entish');
        expect(getTechCost(ent, 'club')).toEqual({ Stone: 5 });
        ent.tech.primitive = 3;
        expect(getAvailableTechs(ent).map((t) => t.id)).not.toContain('stone_axe');

        // smart (-10% Knowledge) / dumb (+5% Knowledge)
        const smart = makePlanetaryState('human');
        smart.race.smart = 1;
        expect(getTechCost(smart, 'housing')).toEqual({ Knowledge: 9 });
        const dumb = makePlanetaryState('human');
        dumb.race.dumb = 1;
        expect(getTechCost(dumb, 'housing')).toEqual({ Knowledge: 11 });
    });

    it('chains from civilized through discovery (foundry -> master_craftsman -> brickworks)', () => {
        const human = makePlanetaryState('human');
        human.tech.primitive = 3;
        human.tech.housing = 1;
        human.tech.currency = 1;
        human.tech.storage = 1;
        human.tech.science = 1;
        human.tech.mining = 3;
        human.tech.axe = 1;
        human.tech.saw = 1;
        human.tech.foundry = 4;

        // Give universities so Knowledge cap >= 32000 (total cost = 12000 + 18500 = 30500)
        human.city.university = { count: 65 };
        human.resource.Knowledge.max = 32600;
        human.resource.Knowledge.amount = 32000;

        const avail = getAvailableTechs(human).map((t) => t.id);
        expect(avail).toContain('master_craftsman');
        expect(canAffordTech(human, 'master_craftsman')).toBe(true);
        expect(researchTech(human, 'master_craftsman')).toBe(true);
        expect(human.tech.foundry).toBe(5);

        expect(getAvailableTechs(human).map((t) => t.id)).toContain('brickworks');
        expect(researchTech(human, 'brickworks')).toBe(true);
        expect(human.tech.foundry).toBe(6);
    });
});

describe('Planetary Progression — Actions, Economy Wiring & Headless Sentience-to-City Run', () => {
    it('executes cmdBuyBuilding, cmdToggleBuilding, and cmdResearchTech with state notifications', () => {
        const s = makePlanetaryState('human');
        s.resource.Lumber.amount = 100;
        replaceState(s);

        let notifications = 0;
        const unsub = subscribeState(() => {
            notifications += 1;
        });

        expect(cmdResearchTech('club')).toBe(true);
        expect(state.tech.primitive).toBe(1);
        expect(notifications).toBe(1);

        state.tech.housing = 1;
        state.tech.mining = 2;
        state.resource.Money.amount = 500;
        state.resource.Lumber.amount = 200;
        expect(cmdBuyBuilding('mine')).toBe(true);
        expect(state.city.mine.count).toBe(1);
        expect(cmdToggleBuilding('mine', 1)).toBe(true);
        expect(state.city.mine.on).toBe(1);
        expect(notifications).toBe(3);

        unsub();
    });

    it('wires building/tech effects in planetaryEconomy (compost, cement_plant, bank, sundial, foundry)', () => {
        const det = makePlanetaryState('human');
        det.race.detritivore = 1;
        det.tech.primitive = 3;
        det.tech.compost = 2;
        det.city.compost = { count: 2 };
        det.resource.Lumber.amount = 100;
        det.resource.Knowledge.display = true;

        tickPlanetaryEconomyFast(det, 1);
        // 2 compost heaps: 2 * (1.2 + 0.8 * 2) * 1.1 (Spring foodMultiplier) = 6.16 Food/s, -1.0 Lumber/s
        expect(det.resource.Food.diff).toBeCloseTo(6.16, 2);
        expect(det.resource.Lumber.diff).toBeCloseTo(-1.0, 2);
        // sundial (primitive >= 3): +1 Knowledge/s
        expect(det.resource.Knowledge.diff).toBeCloseTo(1.0, 2);

        const human = makePlanetaryState('human');
        human.city.cement_plant = { count: 2 };
        human.city.bank = { count: 1 };
        human.city.foundry = { count: 2 };
        recalculatePlanetaryCapsAndMorale(human);
        expect(human.civic.cement_worker.max).toBe(4);
        expect(human.resource.Money.max).toBe(1000 + 1800);

        human.tech.foundry = 5;
        // morale = 102 (sunny +2) -> globalMult = 1.01
        expect(getCraftingRatio(human, 'Plywood')).toBeCloseTo((1 + 2 * 0.05 + 0.1) * 1.01, 4);
    });

    it('simulates a headless run from Sentience (Camp) through discovery to City (>250 citizens)', () => {
        const sim = createFreshState(1000);
        // Transition from Sentience (protoplasm -> human)
        sim.race.species = 'human';
        initPlanetaryState(sim);
        expect(computeSettlementTier(sim).id).toBe('camp');

        // Era 1: primitive
        sim.resource.Lumber.amount = 50;
        sim.resource.Stone.amount = 50;
        expect(researchTech(sim, 'club')).toBe(true);
        expect(researchTech(sim, 'wooden_tools')).toBe(true);
        expect(researchTech(sim, 'sundial')).toBe(true);
        expect(sim.tech.primitive).toBe(3);

        // Tick economy to accumulate initial Knowledge from sundial
        for (let i = 0; i < 100; i += 1) {
            tickPlanetaryEconomyFast(sim, 1);
        }
        expect(sim.resource.Knowledge.amount).toBeGreaterThanOrEqual(99);

        // Era 2: civilized key unlocks
        expect(researchTech(sim, 'housing')).toBe(true);
        expect(researchTech(sim, 'agriculture')).toBe(true);
        expect(researchTech(sim, 'currency')).toBe(true);
        expect(researchTech(sim, 'storage')).toBe(true);
        for (let i = 0; i < 10; i += 1) {
            tickPlanetaryEconomyFast(sim, 1);
        }
        expect(researchTech(sim, 'mining')).toBe(true);

        // Build sheds, farms, housing, and grow to City (>250 citizens)
        sim.city.shed = { count: 20 };
        sim.city.university = { count: 65 };
        sim.city.library = { count: 10 };
        sim.city.bank = { count: 5 };
        recalculatePlanetaryCapsAndMorale(sim);

        // Supply resources for tech chain through discovery (sum Knowledge = 29,385)
        sim.resource.Money.amount = 15000;
        sim.resource.Knowledge.amount = 30000;
        sim.resource.Lumber.amount = 5000;
        sim.resource.Stone.amount = 5000;
        sim.resource.Copper.amount = 2000;
        sim.resource.Iron.amount = 2000;
        sim.resource.Cement.amount = 2000;
        sim.resource.Food.amount = 250;

        for (const techId of [
            'science',
            'metal_working',
            'iron_mining',
            'stone_axe',
            'iron_saw',
            'cement',
            'foundry',
            'artisans',
            'apprentices',
            'carpentry',
            'master_craftsman',
        ]) {
            expect(researchTech(sim, techId)).toBe(true);
        }
        expect(sim.tech.foundry).toBe(5); // discovery era reached

        // Build housing & cottages for >250 citizens and run population growth ticks
        sim.city.cottage = { count: 130 };
        recalculatePlanetaryCapsAndMorale(sim);
        expect(sim.resource.human.max).toBe(260);

        for (let i = 0; i < 260; i += 1) {
            sim.resource.Food.amount = 250;
            tickPlanetaryPopulationLong(sim, () => 0);
        }

        expect(sim.resource.human.amount).toBeGreaterThan(250);
        expect(computeSettlementTier(sim)).toEqual({
            tierIndex: 5,
            id: 'city',
            nameKey: 'tab_city5',
        });
    });
});
