import { state } from '../../core/state.js';
import { view } from '../view.js';

// --- PHASE 1: PRIMORDIAL SOUP WORLD ---
export const microWorld = {
    player: { x: 0, y: 0, vx: 0, vy: 0, angle: 0, pulse: 0 },
    nutrients: [], // { x, y, type: 'rna'|'dna', vx, vy, r, rot }
    helpers: [],   // Spawned by sexual_repro
    bgBubbles: [],
    time: 0
};

export function initMicroWorld() {
    microWorld.player = { x: view.w / 2, y: view.h / 2, vx: 0, vy: 0, angle: 0, pulse: 0 };
    microWorld.nutrients = [];
    microWorld.bgBubbles = [];
    for (let i = 0; i < 28; i++) {
        microWorld.bgBubbles.push({
            x: Math.random() * 1400,
            y: Math.random() * 900,
            r: 3 + Math.random() * 16,
            speed: 6 + Math.random() * 14,
            alpha: 0.04 + Math.random() * 0.08
        });
    }
    for (let i = 0; i < 20; i++) spawnNutrient();
    syncMicroHelpers();
}

export function spawnNutrient() {
    const pad = 30;
    const isDna = Math.random() < (state.evo.nucleus > 0 ? 0.34 : 0.22);
    microWorld.nutrients.push({
        x: pad + Math.random() * Math.max(200, view.w - pad * 2),
        y: pad + Math.random() * Math.max(150, view.h - pad * 2),
        vx: (Math.random() - 0.5) * 24,
        vy: (Math.random() - 0.5) * 24,
        type: isDna ? 'dna' : 'rna',
        r: isDna ? 10 : 8,
        rot: Math.random() * Math.PI * 2
    });
}

export function syncMicroHelpers() {
    const target = (state.evo.sexual_repro || 0) * 2;
    while (microWorld.helpers.length < target) {
        microWorld.helpers.push({
            x: microWorld.player.x + (Math.random() - 0.5) * 80,
            y: microWorld.player.y + (Math.random() - 0.5) * 80,
            vx: 0, vy: 0,
            angle: Math.random() * Math.PI * 2
        });
    }
    if (microWorld.helpers.length > target) {
        microWorld.helpers.length = target;
    }
}
