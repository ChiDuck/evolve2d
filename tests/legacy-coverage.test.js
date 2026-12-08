// Guards the refactor: every top-level function of the original single-file
// game must exist exactly once as an exported function under src/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = new URL('..', import.meta.url).pathname;
const legacy = readFileSync(join(root, 'legacy/original.html'), 'utf8');
const legacyFns = [...legacy.matchAll(/^ {8}function (\w+)/gm)].map(m => m[1]);

function walk(dir) {
    return readdirSync(dir).flatMap(f => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : [];
    });
}
const srcText = walk(join(root, 'src')).map(f => readFileSync(f, 'utf8')).join('\n');

describe('legacy coverage', () => {
    it('found the legacy functions', () => {
        expect(legacyFns.length).toBeGreaterThanOrEqual(67);
    });
    it.each(legacyFns)('%s is exported exactly once', name => {
        const count = [...srcText.matchAll(new RegExp(`^export function ${name}\\b`, 'gm'))].length;
        expect(count).toBe(1);
    });
});
