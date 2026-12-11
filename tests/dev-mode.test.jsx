import { describe, it, expect } from 'vitest';
import { renderToString } from 'preact-render-to-string';
import { isDevModeEnabled } from '../src/core/env.js';
import { createFreshState, initPlanetaryState } from '../src/core/state.js';
import {
    devAddCitizens,
    devFillResources,
    devJumpToGenusFork,
    devJumpToSentienceReady,
    devTriggerEvent,
    devTriggerSentienceNow,
    devUnlockEra,
} from '../src/systems/devTools.js';
import { executePrehistoricAction, tickPrehistoricMid } from '../src/systems/prehistoric.js';
import { tickPlanetaryMid } from '../src/systems/planetary.js';
import { SPECIES_DEF } from '../src/data/species.js';
import { App } from '../src/ui/App.jsx';
import { DevModePanel } from '../src/ui/DevModePanel.jsx';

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

    it('supports Planetary QA presets and hides them when devMode is false', () => {
        const s = createFreshState(0);
        s.settings.lang = 'en';
        s.race.genus = 'humanoid';
        s.race.species = 'human';
        initPlanetaryState(s);

        expect(devUnlockEra(s, 'civilized')).toBe(true);
        expect(s.tech.primitive).toBeGreaterThanOrEqual(3);
        expect(s.tech.housing).toBeGreaterThanOrEqual(1);
        expect(s.resource.Knowledge.display).toBe(true);

        expect(devUnlockEra(s, 'discovery')).toBe(true);
        expect(s.tech.foundry).toBeGreaterThanOrEqual(1);
        expect(s.resource.Plywood.display).toBe(true);

        expect(devFillResources(s)).toBe(true);
        expect(s.resource.Knowledge.amount).toBe(s.resource.Knowledge.max);
        expect(s.resource.Money.amount).toBe(s.resource.Money.max);
        expect(s.resource.Lumber.amount).toBe(s.resource.Lumber.max);

        expect(devAddCitizens(s, 5)).toBe(true);
        tickPlanetaryMid(s);
        expect(s.resource.human.amount).toBe(5);
        expect(s.resource.human.max).toBeGreaterThanOrEqual(5);

        const ev = devTriggerEvent(s, 'inspiration');
        expect(ev.ok).toBe(true);
        expect(s.events.lastId).toBe('inspiration');

        const prodHtml = renderToString(<App initialState={s} devMode={false} />);
        expect(prodHtml).not.toContain('🛠 DEV');
        expect(prodHtml).not.toContain('+5 Citizens');

        const panelHtml = renderToString(<DevModePanel state={s} devActions={{}} />);
        expect(panelHtml).toContain('Fill Resources');
        expect(panelHtml).toContain('+5 Citizens');
        expect(panelHtml).toContain('Unlock Civilized');
        expect(panelHtml).toContain('Unlock Discovery');
        expect(panelHtml).toContain('Trigger Event');
    });
});
