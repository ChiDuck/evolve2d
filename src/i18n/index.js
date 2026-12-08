import { EN_STRINGS } from './en.js';
import { VI_STRINGS } from './vi.js';

export const SUPPORTED_LANGS = ['vi', 'en'];

const DICTIONARIES = {
    en: EN_STRINGS,
    vi: VI_STRINGS,
};

export function loc(key, variables = null, lang = 'vi') {
    const dict = DICTIONARIES[lang] || EN_STRINGS;
    let str = dict[key] ?? EN_STRINGS[key];
    if (typeof str !== 'string') {
        return key;
    }
    if (Array.isArray(variables)) {
        for (let i = 0; i < variables.length; i++) {
            const re = new RegExp(`%${i}(?!\\d)`, 'g');
            str = str.replace(re, String(variables[i]));
        }
    }
    return str;
}
