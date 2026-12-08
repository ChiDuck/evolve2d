import { describe, it, expect } from 'vitest';
import { resolveDioramaClickTarget } from '../src/world/prehistoric/diorama.js';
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
});
