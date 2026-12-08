import { describe, it, expect } from 'vitest';
import {
    BUBBLE_REWARD_MAX,
    BUBBLE_REWARD_MIN,
    computeBubbleEcology,
    resolveDioramaClickTarget,
    rollBubbleReward,
} from '../src/world/prehistoric/diorama.js';
import { createFreshState } from '../src/core/state.js';
import { formDnaCanonical, gatherRnaCanonical } from '../src/systems/prehistoric.js';

describe('Prehistoric Diorama 1:1 Canonical Routing (Issue 06)', () => {
    const nodes = [
        { id: 0, kind: 'DNA', x: 100, y: 100, r: 11 },
        { id: 1, kind: 'RNA', x: 200, y: 100, r: 9 },
    ];

    it('routes DNA node clicks to canonical Form DNA only when DNA is unlocked', () => {
        expect(resolveDioramaClickTarget(100, 100, nodes, false).action).toBe('rna');
        expect(resolveDioramaClickTarget(100, 100, nodes, true).action).toBe('dna');
        expect(resolveDioramaClickTarget(200, 100, nodes, true).action).toBe('rna');
        expect(resolveDioramaClickTarget(400, 300, nodes, true).action).toBe('rna');
    });

    it('produces identical state transitions between Diorama clicks and UI button commands', () => {
        const viaUi = createFreshState(0);
        const viaDiorama = createFreshState(0);

        // 2 Gather RNA + 1 Form DNA
        gatherRnaCanonical(viaUi);
        gatherRnaCanonical(viaUi);
        formDnaCanonical(viaUi);

        for (const [x, y] of [
            [200, 100],
            [200, 100],
            [100, 100],
        ]) {
            const target = resolveDioramaClickTarget(x, y, nodes, Boolean(viaDiorama.resource.DNA.display));
            if (target.action === 'dna') formDnaCanonical(viaDiorama);
            else gatherRnaCanonical(viaDiorama);
        }

        expect(viaDiorama.resource.RNA.amount).toBe(viaUi.resource.RNA.amount);
        expect(viaDiorama.resource.DNA.amount).toBe(viaUi.resource.DNA.amount);
        expect(viaDiorama.evolution).toEqual(viaUi.evolution);
    });

    it('scales bubble spawn interval, lifespan, density, and swim speed with cell evolution', () => {
        const early = createFreshState(0);
        const ecoEarly = computeBubbleEcology(early);
        expect(ecoEarly.dnaChance).toBe(0);
        expect(ecoEarly.spawnIntervalSec).toBe(1.55);
        expect(ecoEarly.lifespanSec).toBe(14);
        expect(ecoEarly.maxBubbles).toBe(10);

        const evolved = createFreshState(0);
        evolved.resource.DNA.display = true;
        evolved.tech.evo = 6;
        evolved.evolution.membrane = { count: 8 };
        evolved.evolution.organelles = { count: 6 };
        evolved.evolution.nucleus = { count: 4 };
        evolved.evolution.mitochondria = { count: 3 };
        const ecoEvolved = computeBubbleEcology(evolved);

        expect(ecoEvolved.dnaChance).toBeGreaterThan(0.22);
        expect(ecoEvolved.spawnIntervalSec).toBeLessThan(ecoEarly.spawnIntervalSec);
        expect(ecoEvolved.lifespanSec).toBeLessThan(ecoEarly.lifespanSec);
        expect(ecoEvolved.maxBubbles).toBeGreaterThan(ecoEarly.maxBubbles);
        expect(ecoEvolved.swimSpeed).toBeGreaterThan(ecoEarly.swimSpeed);
    });

    it('rolls bubble rewards in [3, 7] and applies multi-point RNA/DNA eating cleanly', () => {
        expect(rollBubbleReward(() => 0)).toBe(BUBBLE_REWARD_MIN);
        expect(rollBubbleReward(() => 0.999)).toBe(BUBBLE_REWARD_MAX);

        const s = createFreshState(0);
        expect(gatherRnaCanonical(s, 7)).toBe(7);
        expect(s.resource.RNA.amount).toBe(7);
        expect(s.resource.DNA.display).toBe(true);

        // 7 RNA can synthesize at most 3 DNA (consumes 6 RNA, leaves 1 RNA)
        expect(formDnaCanonical(s, 5)).toBe(3);
        expect(s.resource.RNA.amount).toBe(1);
        expect(s.resource.DNA.amount).toBe(3);
    });
});
