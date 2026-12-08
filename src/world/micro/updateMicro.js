import { AudioFX } from '../../audio/audioFx.js';
import { state } from '../../core/state.js';
import { keys, pointer } from '../../input/pointer.js';
import { getPlasmidBonus } from '../../systems/economy.js';
import { addFloatingText, spawnBurst } from '../effects.js';
import { microWorld, spawnNutrient } from './microWorld.js';
import { view } from '../view.js';

export function updateMicroWorld(dt) {
    microWorld.time += dt;
    const p = microWorld.player;
    p.pulse += dt * 4;

    // Movement speed scales with Eukaryotic upgrade
    const maxSpd = (state.evo.eukaryotic ? 215 : 155);
    let ax = 0, ay = 0;

    if (keys['ArrowUp'] || keys['KeyW']) ay -= 1;
    if (keys['ArrowDown'] || keys['KeyS']) ay += 1;
    if (keys['ArrowLeft'] || keys['KeyA']) ax -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) ax += 1;

    if (ax !== 0 || ay !== 0) {
        const len = Math.hypot(ax, ay);
        p.vx += (ax / len) * maxSpd * 6 * dt;
        p.vy += (ay / len) * maxSpd * 6 * dt;
    } else if (pointer.active) {
        const dx = pointer.x - p.x;
        const dy = pointer.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
            const pull = Math.min(1, dist / 90);
            p.vx += (dx / dist) * maxSpd * 5.2 * pull * dt;
            p.vy += (dy / dist) * maxSpd * 5.2 * pull * dt;
        }
    }

    // Fluid drag
    p.vx *= Math.pow(0.08, dt);
    p.vy *= Math.pow(0.08, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (Math.hypot(p.vx, p.vy) > 5) {
        p.angle = Math.atan2(p.vy, p.vx);
    }

    // Keep inside canvas
    const radius = 20 + (state.evo.membrane || 0) * 3 + (state.evo.eukaryotic ? 5 : 0);
    p.x = Math.max(radius, Math.min(view.w - radius, p.x));
    p.y = Math.max(radius, Math.min(view.h - radius, p.y));

    // Background bubbles
    for (const b of microWorld.bgBubbles) {
        b.y -= b.speed * dt;
        if (b.y < -30) {
            b.y = view.h + 30;
            b.x = Math.random() * view.w;
        }
    }

    // Spawn nutrients
    const maxNutrients = 22 + (state.evo.membrane || 0) * 2;
    if (microWorld.nutrients.length < maxNutrients && Math.random() < dt * 2.5) {
        spawnNutrient();
    }

    // Helpers (Sexual reproduction) chase nearest nutrient
    for (const h of microWorld.helpers) {
        let best = null, bestD = 9999;
        for (const n of microWorld.nutrients) {
            const d = Math.hypot(n.x - h.x, n.y - h.y);
            if (d < bestD) { bestD = d; best = n; }
        }
        if (best) {
            const ang = Math.atan2(best.y - h.y, best.x - h.x);
            h.vx += Math.cos(ang) * 260 * dt;
            h.vy += Math.sin(ang) * 260 * dt;
        }
        h.vx *= Math.pow(0.15, dt);
        h.vy *= Math.pow(0.15, dt);
        h.x = Math.max(12, Math.min(view.w - 12, h.x + h.vx * dt));
        h.y = Math.max(12, Math.min(view.h - 12, h.y + h.vy * dt));
        h.angle = Math.atan2(h.vy, h.vx);
    }

    // Nutrient movement & pickup collision
    const pickupR = radius + 12 + (state.evo.membrane || 0) * 5;
    const yieldMult = (state.evo.eukaryotic ? 1.8 : 1.0) * (1 + (state.evo.mitochondria || 0) * 0.4) * getPlasmidBonus();

    for (let i = microWorld.nutrients.length - 1; i >= 0; i--) {
        const n = microWorld.nutrients[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.rot += dt * 1.6;
        if (n.x < 15 || n.x > view.w - 15) n.vx *= -1;
        if (n.y < 15 || n.y > view.h - 15) n.vy *= -1;

        // Gentle attraction toward player when close
        const dp = Math.hypot(n.x - p.x, n.y - p.y);
        if (dp < pickupR * 1.9 && dp > 1) {
            n.x += ((p.x - n.x) / dp) * 95 * dt;
            n.y += ((p.y - n.y) / dp) * 95 * dt;
        }

        let collectedBy = null;
        if (dp < pickupR) collectedBy = p;
        else {
            for (const h of microWorld.helpers) {
                if (Math.hypot(n.x - h.x, n.y - h.y) < 22) {
                    collectedBy = h;
                    break;
                }
            }
        }

        if (collectedBy) {
            if (n.type === 'rna') {
                const amt = 4 * yieldMult;
                state.res.rna = Math.min(state.caps.rna, state.res.rna + amt);
                addFloatingText(n.x, n.y, `+${amt.toFixed(1)} RNA`, '#b8bb26');
                spawnBurst(n.x, n.y, '#b8bb26', 6);
                if (collectedBy === p) AudioFX.playPickup('E5');
            } else {
                const amt = 3 * yieldMult;
                state.res.dna = Math.min(state.caps.dna, state.res.dna + amt);
                addFloatingText(n.x, n.y, `+${amt.toFixed(1)} DNA`, '#83a598');
                spawnBurst(n.x, n.y, '#83a598', 7);
                if (collectedBy === p) AudioFX.playPickup('A5');
            }
            microWorld.nutrients.splice(i, 1);
        }
    }
}
