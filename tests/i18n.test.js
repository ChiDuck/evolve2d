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
});
