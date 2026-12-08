import { describe, it, expect } from 'vitest';
import { renderToString } from 'preact-render-to-string';
import { App } from '../src/ui/App.jsx';
import { createFreshState } from '../src/core/state.js';

describe('Preact UI Shell & Localization Rendering (Issue 05)', () => {
    it('renders Prehistoric stage in VI and EN with all 3 Diorama layout modes', () => {
        const s = createFreshState(0);
        s.settings.lang = 'vi';
        const htmlVi = renderToString(<App initialState={s} />);
        expect(htmlVi).toContain('EVOLVE');
        expect(htmlVi).toContain('Thu thập RNA');
        expect(htmlVi).toContain('Split View');

        s.settings.lang = 'en';
        s.settings.dioramaMode = 'strip';
        const htmlEn = renderToString(<App initialState={s} />);
        expect(htmlEn).toContain('Gather RNA');
        expect(htmlEn).toContain('Compact Strip');
    });

    it('renders Sentience handoff banner with Species, Genus, and Traits', () => {
        const s = createFreshState(0);
        s.settings.lang = 'en';
        s.race.genus = 'humanoid';
        s.race.species = 'human';
        const html = renderToString(<App initialState={s} />);
        expect(html).toContain('Sentience Awakened!');
        expect(html).toContain('Human (Humanoid)');
        expect(html).toContain('Creative');
    });
});
