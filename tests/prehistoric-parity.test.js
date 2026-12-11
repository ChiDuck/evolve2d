import { describe, it, expect } from 'vitest';
import { createFreshState } from '../src/core/state.js';
import { GENUS_DEF, SPECIES_DEF, getCombinedTraitsForSpecies } from '../src/data/species.js';
import {
    executePrehistoricAction,
    formDnaCanonical,
    gatherRnaCanonical,
    getActionCost,
    recalculatePrehistoricCaps,
    tickPrehistoricFast,
} from '../src/systems/prehistoric.js';

describe('Prehistoric 1:1 Canonical Parity (Issue 04)', () => {
    it('matches exact upstream evolveCosts and retroactive mitochondria caps', () => {
        const s = createFreshState(0);
        s.evolution.membrane = { count: 0 };
        s.evolution.organelles = { count: 0 };
        s.evolution.nucleus = { count: 0 };
        s.evolution.eukaryotic_cell = { count: 0 };
        s.evolution.mitochondria = { count: 0 };

        // membrane: count * 2 + 2
        expect(getActionCost(s, 'membrane')).toEqual({ RNA: 2 });
        s.evolution.membrane.count = 3;
        expect(getActionCost(s, 'membrane')).toEqual({ RNA: 8 });

        // organelles: RNA = count * 8 + 12, DNA = count * 4 + 4
        expect(getActionCost(s, 'organelles')).toEqual({ RNA: 12, DNA: 4 });
        s.evolution.organelles.count = 2;
        expect(getActionCost(s, 'organelles')).toEqual({ RNA: 28, DNA: 12 });

        // nucleus before & after multicellular (evo >= 4)
        s.evolution.nucleus.count = 2;
        expect(getActionCost(s, 'nucleus')).toEqual({ RNA: 102, DNA: 50 });
        s.tech.evo = 4;
        expect(getActionCost(s, 'nucleus')).toEqual({ RNA: 70, DNA: 42 });

        // Retroactive mitochondria cap formula:
        // RNA.max = 100 + membrane * (mito * 5 + 5)
        // DNA.max = 100 + eukaryotic_cell * (mito * 10 + 10)
        s.evolution.membrane.count = 4;
        s.evolution.eukaryotic_cell.count = 3;
        s.evolution.mitochondria.count = 0;
        recalculatePrehistoricCaps(s);
        expect(s.resource.RNA.max).toBe(120);
        expect(s.resource.DNA.max).toBe(130);

        s.evolution.mitochondria.count = 2;
        recalculatePrehistoricCaps(s);
        expect(s.resource.RNA.max).toBe(160); // 100 + 4 * 15
        expect(s.resource.DNA.max).toBe(190); // 100 + 3 * 30
    });

    it('matches exact sequential unlock thresholds and fastLoop rates', () => {
        const s = createFreshState(0);

        expect(gatherRnaCanonical(s)).toBe(1);
        expect(s.resource.DNA.display).toBe(false);
        expect(gatherRnaCanonical(s)).toBe(1);
        expect(s.resource.DNA.display).toBe(true);
        expect(s.evolution.dna).toBe(1);

        // Form DNA consumes 2 RNA -> 1 DNA
        expect(formDnaCanonical(s)).toBe(1);
        expect(s.resource.RNA.amount).toBe(0);
        expect(s.resource.DNA.amount).toBe(1);

        // Reach 10 RNA -> unlocks membrane
        for (let i = 0; i < 10; i++) gatherRnaCanonical(s);
        expect(s.evolution.membrane).toEqual({ count: 0 });

        // Reach 4 DNA -> unlocks organelles
        s.resource.RNA.amount = 10;
        for (let i = 0; i < 3; i++) formDnaCanonical(s);
        expect(s.resource.DNA.amount).toBe(4);
        expect(s.evolution.organelles).toEqual({ count: 0 });

        // Test fastLoop: 2 organelles at evo 1 -> +2 RNA/s (+0.5 per 250ms fastLoop)
        s.evolution.organelles.count = 2;
        s.resource.RNA.amount = 0;
        tickPrehistoricFast(s, 0.25);
        expect(s.resource.RNA.amount).toBeCloseTo(0.5);
        expect(s.resource.RNA.diff).toBe(2);
        // organelles >= 2 unlocks nucleus
        expect(s.evolution.nucleus).toEqual({ count: 0 });

        // At evo >= 2 (sexual_reproduction), organelles double to +2 RNA/s each -> +4 RNA/s
        s.tech.evo = 2;
        s.resource.RNA.amount = 0;
        tickPrehistoricFast(s, 0.25);
        expect(s.resource.RNA.amount).toBeCloseTo(1.0);
        expect(s.resource.RNA.diff).toBe(4);
    });

    it('completes all 10 first-run Grassland/Standard Genus paths to Sentience with canonical Species and Traits', () => {
        const genusPaths = {
            humanoid: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'mammals', 'humanoid', 'sentience'],
            giant: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'mammals', 'gigantism', 'sentience'],
            small: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'mammals', 'dwarfism', 'sentience'],
            carnivore: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'mammals', 'animalism', 'carnivore', 'sentience'],
            herbivore: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'mammals', 'animalism', 'herbivore', 'sentience'],
            avian: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'eggshell', 'endothermic', 'sentience'],
            reptilian: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'eggshell', 'ectothermic', 'sentience'],
            insectoid: ['sexual_reproduction', 'phagocytosis', 'multicellular', 'bilateral_symmetry', 'athropods', 'sentience'],
            plant: ['sexual_reproduction', 'chloroplasts', 'multicellular', 'poikilohydric', 'bryophyte', 'sentience'],
            fungi: ['sexual_reproduction', 'chitin', 'multicellular', 'spores', 'bryophyte', 'sentience'],
        };

        for (const [expectedGenus, steps] of Object.entries(genusPaths)) {
            const s = createFreshState(0);
            s.tech.evo = 1;
            s.resource.RNA.max = 500;
            s.resource.DNA.max = 500;
            s.resource.DNA.display = true;

            let lastResult = null;
            for (const step of steps) {
                s.resource.RNA.amount = 500;
                s.resource.DNA.amount = 500;
                lastResult = executePrehistoricAction(s, step, () => 0);
                expect(lastResult.ok, `Step "${step}" failed for genus "${expectedGenus}"`).toBe(true);
            }

            expect(lastResult.sentience).toBe(true);
            expect(s.race.genus).toBe(expectedGenus);
            expect(SPECIES_DEF[s.race.species].type).toBe(expectedGenus);
            expect(s.tech.evo).toBe(8);
            expect(s.resource.RNA.display).toBe(false);
            expect(s.resource.DNA.display).toBe(false);
            expect(s.resource[s.race.species].display).toBe(true);
            expect(s.resource.Food.max).toBe(250);
            expect(s.city.morale.current).toBe(100);
            expect(s.civic.d_job).toBe(s.race.carnivore ? 'hunter' : 'unemployed');
            expect(s.events.timer).toBe(40);

            const expectedTraits = getCombinedTraitsForSpecies(s.race.species);
            expect(expectedTraits.length).toBeGreaterThanOrEqual(4);
            for (const traitId of expectedTraits) {
                expect(s.race[traitId]).toBe(1);
            }
            for (const gTrait of GENUS_DEF[expectedGenus].traits) {
                expect(s.race[gTrait]).toBe(1);
            }
        }
    });
});
