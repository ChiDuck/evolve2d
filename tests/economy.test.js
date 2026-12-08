import { beforeEach, describe, expect, it } from 'vitest';
import { state } from '../src/core/state.js';
import {
    canAfford, getBuildingCost, getPlasmidBonus, getSpeciesMod, recalculateEconomy, spendResources,
} from '../src/systems/economy.js';
import { BUILDINGS_DEF } from '../src/data/buildings.js';
import { civState, freshState } from './helpers.js';

describe('helpers', () => {
    beforeEach(() => freshState());

    it('plasmid bonus is +3% per plasmid', () => {
        expect(getPlasmidBonus()).toBe(1);
        state.plasmids = 10;
        expect(getPlasmidBonus()).toBeCloseTo(1.3);
    });

    it('species modifier defaults to 1 and reads species bonus', () => {
        expect(getSpeciesMod('lumber')).toBe(1);
        state.species = 'elf';
        expect(getSpeciesMod('lumber')).toBe(1.3);
        expect(getSpeciesMod('stone')).toBe(1);
    });

    it('building cost scales exponentially with count', () => {
        const farm = BUILDINGS_DEF.find(b => b.id === 'farm');
        expect(getBuildingCost(farm)).toEqual({ lumber: 25, stone: 10 });
        state.buildings.farm = 2;
        expect(getBuildingCost(farm)).toEqual({
            lumber: Math.ceil(25 * 1.25 ** 2),
            stone: Math.ceil(10 * 1.25 ** 2),
        });
    });

    it('canAfford / spendResources', () => {
        expect(canAfford({ food: 25, lumber: 20 })).toBe(true);
        expect(canAfford({ food: 26 })).toBe(false);
        expect(canAfford({ uranium: 1 })).toBe(false);
        spendResources({ food: 30, lumber: 5 });
        expect(state.res.food).toBe(0); // clamps at 0
        expect(state.res.lumber).toBe(15);
    });
});

describe('recalculateEconomy — phase 1', () => {
    it('fresh cell has base caps and no passive rates', () => {
        freshState();
        recalculateEconomy();
        expect(state.caps).toMatchObject({ rna: 100, dna: 80 });
        expect(state.rates).toMatchObject({ rna: 0, dna: 0 });
    });

    it('upgrades raise caps and rates', () => {
        freshState();
        Object.assign(state.evo, { membrane: 2, organelles: 3, nucleus: 1, mitochondria: 1, eukaryotic: 1, multicellular: 1 });
        recalculateEconomy();
        expect(state.caps.rna).toBe(100 + 2 * 65 + 150);
        expect(state.caps.dna).toBe(80 + 2 * 45 + 80 + 120);
        expect(state.rates.rna).toBeCloseTo(3 * 1.2 * 1.4 * 1.5);
        expect(state.rates.dna).toBeCloseTo(1 * 0.85 * 1.4 * 1.5);
    });
});

describe('recalculateEconomy — phase 2', () => {
    it('starting village: housing, morale, food balance', () => {
        civState({ species: 'elf' });
        recalculateEconomy();
        expect(state.maxPop).toBe(2);
        // sunny weather (+5), tax 15 → penalty (15-10)*1.2 = 6
        expect(state.morale).toBe(99);
        const gMult = 0.99;
        const foodProd = 1 * 1.6 * 1.1 * 1.15 * gMult;
        expect(state.rates.food).toBeCloseTo(foodProd - 2 * 0.35);
        expect(state.rates.lumber).toBeCloseTo(1 * 1.1 * 1.3 * gMult);
    });

    it('morale is clamped to [50, 160]', () => {
        civState({ taxRate: 40, weatherIdx: 3 });
        recalculateEconomy();
        expect(state.morale).toBe(54); // 100 - 10 - 36
        civState({ taxRate: 0, buildings: { amphitheatre: 10 } });
        recalculateEconomy();
        expect(state.morale).toBe(160);
    });

    it('power deficit cuts uranium output', () => {
        civState({ buildings: { uranium_mine: 1 } });
        recalculateEconomy();
        expect(state.powerNet).toBe(-2);
        const unpowered = state.rates.uranium;
        civState({ buildings: { uranium_mine: 1, power_plant: 1 } });
        recalculateEconomy();
        expect(state.powerNet).toBe(4);
        expect(state.rates.uranium / unpowered).toBeCloseTo(1 / 0.4);
    });

    it('sheds raise storage caps', () => {
        civState({ buildings: { shed: 2 } });
        recalculateEconomy();
        expect(state.caps.food).toBe(750);
        expect(state.caps.money).toBe(2200);
    });
});
