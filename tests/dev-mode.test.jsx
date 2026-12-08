import { describe, it, expect } from 'vitest';
import { renderToString } from 'preact-render-to-string';
import { isDevModeEnabled } from '../src/core/env.js';
import { createFreshState } from '../src/core/state.js';
import {
    devJumpToGenusFork,
    devJumpToSentienceReady,
    devTriggerSentienceNow,
} from '../src/systems/devTools.js';
import { executePrehistoricAction, tickPrehistoricMid } from '../src/systems/prehistoric.js';
import { SPECIES_DEF } from '../src/data/species.js';
import { App } from '../src/ui/App.jsx';

describe('Dev Mode (VITE_DEV_MODE)', () => {
    it('activates strictly when VITE_DEV_MODE is true or 1', () => {
        expect(isDevModeEnabled({})).toBe(false);
        expect(isDevModeEnabled({ VITE_DEV_MODE: 'false' })).toBe(false);
        expect(isDevModeEnabled({ VITE_DEV_MODE: '0' })).toBe(false);
        expect(isDevModeEnabled({ VITE_DEV_MODE: 'true' })).toBe(true);
        expect(isDevModeEnabled({ VITE_DEV_MODE: '1' })).toBe(true);
    });

    it('jumps cleanly to Genus Fork and Sentience Ready without midLoop clobbering caps', () => {
        const s = createFreshState(0);
        expect(devJumpToGenusFork(s)).toBe(true);
        tickPrehistoricMid(s);
        expect(s.tech.evo).toBe(5);
        expect(s.resource.RNA.max).toBeGreaterThanOrEqual(300);
        expect(s.resource.DNA.max).toBeGreaterThanOrEqual(300);

        expect(devJumpToSentienceReady(s, 'avian')).toBe(true);
        tickPrehistoricMid(s);
        expect(s.tech.evo).toBe(7);
        expect(s.evolution.final).toBe(100);

        const res = executePrehistoricAction(s, 'sentience', () => 0);
        expect(res.ok).toBe(true);
        expect(res.sentience).toBe(true);
        expect(s.race.genus).toBe('avian');
        expect(SPECIES_DEF[s.race.species].type).toBe('avian');
    });

    it('triggers Sentience immediately for a chosen Genus', () => {
        const s = createFreshState(0);
        const res = devTriggerSentienceNow(s, 'fungi', () => 0);
        expect(res.ok).toBe(true);
        expect(s.race.genus).toBe('fungi');
        expect(SPECIES_DEF[s.race.species].type).toBe('fungi');
    });

    it('hides DEV button completely when devMode is false and shows it when true', () => {
        const s = createFreshState(0);
        const prodHtml = renderToString(<App initialState={s} devMode={false} />);
        expect(prodHtml).not.toContain('🛠 DEV');

        const devHtml = renderToString(<App initialState={s} devMode={true} />);
        expect(devHtml).toContain('🛠 DEV');
    });
});
