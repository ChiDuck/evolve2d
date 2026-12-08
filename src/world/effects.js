import { ctx } from './view.js';

// Floating texts & particles (shared across phases)
export const floatingTexts = [];

export const particles = [];

export function addFloatingText(x, y, text, color = '#b8bb26', isWorld = false) {
    floatingTexts.push({ x, y, text, color, life: 1.15, maxLife: 1.15, isWorld });
}

export function spawnBurst(x, y, color, count = 8, isWorld = false) {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 80;
        particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 2 + Math.random() * 3,
            color,
            life: 0.45 + Math.random() * 0.3,
            maxLife: 0.75,
            isWorld
        });
    }
}

export function drawParticles(worldFlag) {
    for (const p of particles) {
        if (!!p.isWorld !== worldFlag) continue;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

export function drawFloatingTexts(worldFlag) {
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const f of floatingTexts) {
        if (!!f.isWorld !== worldFlag) continue;
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.fillStyle = '#1d2021';
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
}

/** Advance floating texts & particles (shared across phases). */
export function updateEffects(dt) {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const f = floatingTexts[i];
        f.y -= 28 * dt;
        f.life -= dt;
        if (f.life <= 0) floatingTexts.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }
}
