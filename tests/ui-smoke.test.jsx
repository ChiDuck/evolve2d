import { describe, it, expect } from 'vitest';
import { renderToString } from 'preact-render-to-string';
import { App, formatInspectEventToast } from '../src/ui/App.jsx';
import { TopBar } from '../src/ui/TopBar.jsx';
import { ResourceBar } from '../src/ui/ResourceBar.jsx';
import { CityPanel } from '../src/ui/CityPanel.jsx';
import { JobsPanel } from '../src/ui/JobsPanel.jsx';
import { ResearchPanel } from '../src/ui/ResearchPanel.jsx';
import { createFreshState, initPlanetaryState } from '../src/core/state.js';

describe('Preact UI Shell & Localization Rendering (Issue 06)', () => {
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

    it('renders Planetary TopBar and grouped ResourceBar in EN and VI without crashing on raw fixtures', () => {
        // Raw fixture without initPlanetaryState must not throw
        const raw = createFreshState(0);
        raw.settings.lang = 'en';
        raw.race.genus = 'humanoid';
        raw.race.species = 'human';
        const rawTop = renderToString(<TopBar state={raw} />);
        const rawRes = renderToString(<ResourceBar state={raw} />);
        expect(rawTop).toContain('Camp');
        expect(rawRes).toContain('Raw Resources');

        const s = createFreshState(0);
        s.settings.lang = 'en';
        s.race.genus = 'humanoid';
        s.race.species = 'human';
        initPlanetaryState(s);
        s.resource.Lumber.display = true;
        s.resource.Lumber.amount = 200;
        s.resource.Lumber.max = 200;
        s.resource.Plywood.display = true;
        s.resource.Plywood.amount = 3;
        s.resource.human.amount = 7;
        s.resource.human.max = 10;
        s.city.calendar.year = 1;
        s.city.calendar.day = 12;
        s.city.morale.current = 108;

        const topEn = renderToString(<TopBar state={s} />);
        expect(topEn).toContain('Hamlet');
        expect(topEn).toContain('Spring');
        expect(topEn).toContain('108%');
        expect(topEn).toContain('7/10');

        const resEn = renderToString(<ResourceBar state={s} />);
        expect(resEn).toContain('Raw Resources');
        expect(resEn).toContain('Crafted Materials');
        expect(resEn).toContain('Lumber');
        expect(resEn).toContain('Plywood');
        expect(resEn).toContain('+1');
        expect(resEn).toContain('MAX');

        s.settings.lang = 'vi';
        const resVi = renderToString(<ResourceBar state={s} />);
        expect(resVi).toContain('Tài nguyên thô');
        expect(resVi).toContain('Vật liệu chế tạo');
    });

    it('renders 4-tab Planetary App and panels in EN and VI without crashing on raw fixtures', () => {
        const raw = createFreshState(0);
        raw.settings.lang = 'en';
        raw.race.genus = 'humanoid';
        raw.race.species = 'human';

        const appEn = renderToString(<App initialState={raw} />);
        expect(appEn).toContain('City');
        expect(appEn).toContain('Jobs &amp; Craft');
        expect(appEn).toContain('Research');
        expect(appEn).toContain('Log');
        expect(appEn).toContain('Settlement Buildings');

        expect(renderToString(<CityPanel state={raw} />)).toContain('Settlement Buildings');
        expect(renderToString(<JobsPanel state={raw} />)).toContain('Citizen Assignments');
        expect(renderToString(<ResearchPanel state={raw} />)).toContain('Available Research');

        const s = createFreshState(0);
        s.settings.lang = 'vi';
        s.race.genus = 'humanoid';
        s.race.species = 'human';
        initPlanetaryState(s);
        s.tech.housing = 1;
        s.civic.farmer.display = true;
        s.civic.craftsman.display = true;

        const appVi = renderToString(<App initialState={s} />);
        expect(appVi).toContain('Thành thị');
        expect(appVi).toContain('Nghề &amp; Chế tạo');
        expect(appVi).toContain('Nghiên cứu');
        expect(appVi).toContain('Nhật ký');

        const cityVi = renderToString(<CityPanel state={s} />);
        expect(cityVi).toContain('Thu thập thủ công');
        expect(cityVi).toContain('Cabin');

        const jobsVi = renderToString(<JobsPanel state={s} />);
        expect(jobsVi).toContain('Nông dân');
        expect(jobsVi).toContain('Chế tạo &amp; Xưởng đúc');

        const resVi = renderToString(<ResearchPanel state={s} />);
        expect(resVi).toContain('Gậy gỗ (Club)');
    });

    it('formats inspect-event cues into localized toast strings in EN and VI', () => {
        expect(formatInspectEventToast('Custom notice', 'en')).toBe('Custom notice');

        const fireCue = {
            id: 'fire',
            visualType: 'fire',
            titleKey: 'event_fire',
            logKey: 'event_fire',
            vars: [25],
        };
        const enToast = formatInspectEventToast(fireCue, 'en');
        expect(enToast).toContain('25');
        expect(enToast).not.toContain('%0');
        expect(enToast).not.toContain('[object Object]');

        const viToast = formatInspectEventToast(fireCue, 'vi');
        expect(viToast).toContain('25');
        expect(viToast).not.toContain('%0');
    });
});
