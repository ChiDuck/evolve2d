import { describe, it, expect } from 'vitest';
import { EN_STRINGS } from '../src/i18n/en.js';
import { VI_STRINGS } from '../src/i18n/vi.js';
import { loc } from '../src/i18n/index.js';

describe('Bilingual VI/EN Localization (Issue 03)', () => {
    it('has 100% VI coverage for every active M1.0 EN key', () => {
        const enKeys = Object.keys(EN_STRINGS);
        const missingInVi = enKeys.filter((k) => !(k in VI_STRINGS));
        expect(missingInVi).toEqual([]);
    });

    it('preserves all %0/%1 placeholder tokens identically between EN and VI', () => {
        for (const [key, enVal] of Object.entries(EN_STRINGS)) {
            const enTokens = (enVal.match(/%\d+(?!\d)/g) || []).sort();
            const viVal = VI_STRINGS[key];
            const viTokens = (viVal.match(/%\d+(?!\d)/g) || []).sort();
            expect(viTokens, `Placeholder mismatch for key "${key}"`).toEqual(enTokens);
        }
    });

    it('interpolates %0/%1 placeholders and falls back cleanly', () => {
        expect(loc('evo_rna', [1], 'en')).toBe('Creates 1 RNA');
        expect(loc('evo_rna', [1], 'vi')).toBe('Tạo 1 RNA');
        expect(loc('ui_sentience_banner_desc', ['Human', 'Humanoid'], 'en')).toContain('Human (Humanoid)');
        expect(loc('nonexistent_key_xyz', null, 'vi')).toBe('nonexistent_key_xyz');
    });

    it('includes all M1.1 Planetary keys in EN and VI with exact verbatim EN and placeholder parity', () => {
        const requiredKeys = [
            'resource_Money_name',
            'resource_Knowledge_name',
            'resource_Food_name',
            'resource_Lumber_name',
            'resource_Stone_name',
            'resource_Wrought_Iron_name',
            'citizen',
            'season_spring',
            'season_winter',
            'sunny_windy',
            'moon5',
            'tab_city1',
            'tab_city5',
            'job_unemployed',
            'job_farmer_desc',
            'job_cement_worker_desc',
            'city_basic_housing_title',
            'city_foundry',
            'tech_club',
            'tech_agriculture',
            'tech_electricity',
            'event_inspiration',
            'event_chicken',
        ];
        for (const key of requiredKeys) {
            expect(EN_STRINGS[key], `Missing EN key: ${key}`).toBeTruthy();
            expect(VI_STRINGS[key], `Missing VI key: ${key}`).toBeTruthy();
        }
        expect(EN_STRINGS.resource_Wrought_Iron_name).toBe('Wrought Iron');
        expect(EN_STRINGS.tab_city1).toBe('Camp');
        expect(EN_STRINGS.tech_club).toBe('Club');
        expect(EN_STRINGS.event_fire).toBe('A fire has broken out, destroying %0 lumber.');
        expect(loc('event_fire', [25], 'en')).toBe('A fire has broken out, destroying 25 lumber.');
    });
});
