import { state } from '../../core/state.js';
import { microWorld } from './microWorld.js';
import { ctx, view } from '../view.js';

export function renderMicroWorld() {
    // Deep bioluminescent ocean gradient
    const grad = ctx.createRadialGradient(view.w / 2, view.h / 2, 40, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.75);
    grad.addColorStop(0, '#102a30');
    grad.addColorStop(0.55, '#0b1c22');
    grad.addColorStop(1, '#071115');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, view.w, view.h);

    // Subtle microscopic grid
    ctx.strokeStyle = 'rgba(131, 165, 152, 0.05)';
    ctx.lineWidth = 1;
    const step = 48;
    const off = (microWorld.time * 8) % step;
    for (let x = -off; x < view.w; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, view.h); ctx.stroke();
    }
    for (let y = -off; y < view.h; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(view.w, y); ctx.stroke();
    }

    // Ambient bubbles
    for (const b of microWorld.bgBubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(142, 192, 124, ${b.alpha})`;
        ctx.fill();
    }

    // Nutrients (RNA & DNA)
    for (const n of microWorld.nutrients) {
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(n.rot);
        if (n.type === 'rna') {
            // Glowing green single wavy strand
            ctx.shadowColor = '#b8bb26';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = '#b8bb26';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-8, -4);
            ctx.quadraticCurveTo(0, 6, 8, -4);
            ctx.stroke();
            ctx.fillStyle = '#ebdbb2';
            ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        } else {
            // Cyan DNA double helix glyph
            ctx.shadowColor = '#83a598';
            ctx.shadowBlur = 12;
            ctx.strokeStyle = '#83a598';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-9, -4); ctx.quadraticCurveTo(0, 5, 9, -4);
            ctx.moveTo(-9, 4); ctx.quadraticCurveTo(0, -5, 9, 4);
            ctx.stroke();
            ctx.fillStyle = '#fabd2f';
            ctx.beginPath(); ctx.arc(-4, 0, 2, 0, Math.PI * 2); ctx.arc(4, 0, 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // Helper daughter cells (Sexual reproduction)
    for (const h of microWorld.helpers) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.angle);
        ctx.fillStyle = 'rgba(142, 192, 124, 0.35)';
        ctx.strokeStyle = '#8ec07c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 9, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d3869b';
        ctx.beginPath(); ctx.arc(2, 0, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // PLAYER PROTOPLASM / EVOLVING CELL
    const p = microWorld.player;
    const mem = state.evo.membrane || 0;
    const org = state.evo.organelles || 0;
    const nuc = state.evo.nucleus || 0;
    const euk = state.evo.eukaryotic || 0;
    const mito = state.evo.mitochondria || 0;
    const multi = state.evo.multicellular || 0;

    const baseR = 20 + mem * 3 + (euk ? 6 : 0);
    const wobble = Math.sin(p.pulse) * 1.8;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Multicellular outer companion blobs
    if (multi) {
        for (let k = 0; k < 4; k++) {
            const a = microWorld.time * 0.9 + (k * Math.PI) / 2;
            const cx = Math.cos(a) * (baseR + 10);
            const cy = Math.sin(a) * (baseR + 10);
            ctx.fillStyle = 'rgba(184, 187, 38, 0.22)';
            ctx.strokeStyle = '#b8bb26';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(cx, cy, 11, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        }
    }

    // Eukaryotic cilia / flagella
    if (euk) {
        ctx.save();
        ctx.rotate(p.angle);
        ctx.strokeStyle = '#8ec07c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-baseR, 0);
        const wave = Math.sin(microWorld.time * 16) * 9;
        ctx.quadraticCurveTo(-baseR - 14, wave, -baseR - 28, -wave * 0.7);
        ctx.stroke();
        ctx.restore();
    }

    // Outer glowing membrane
    ctx.shadowColor = mem > 0 ? '#8ec07c' : '#b8bb26';
    ctx.shadowBlur = 16 + mem * 3;
    ctx.fillStyle = 'rgba(142, 192, 124, 0.24)';
    ctx.strokeStyle = mem >= 3 ? '#fabd2f' : '#b8bb26';
    ctx.lineWidth = 2.5 + mem * 0.8;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.25) {
        const r = baseR + Math.sin(a * 5 + microWorld.time * 4) * (1.8 + wobble * 0.3);
        const vx = Math.cos(a) * r;
        const vy = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Organelles orbiting inside
    for (let i = 0; i < org; i++) {
        const a = microWorld.time * 1.8 + (i * Math.PI * 2) / Math.max(1, org);
        const ox = Math.cos(a) * (baseR * 0.55);
        const oy = Math.sin(a) * (baseR * 0.55);
        ctx.fillStyle = '#8ec07c';
        ctx.beginPath();
        ctx.arc(ox, oy, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // Mitochondria energy beans
    for (let i = 0; i < mito; i++) {
        const a = -microWorld.time * 1.2 + (i * Math.PI * 2) / Math.max(1, mito) + 0.6;
        const mx = Math.cos(a) * (baseR * 0.42);
        const my = Math.sin(a) * (baseR * 0.42);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(a);
        ctx.fillStyle = '#fe8019';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Nucleus core
    if (nuc > 0) {
        ctx.fillStyle = '#d3869b';
        ctx.shadowColor = '#d3869b';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(0, 0, 6 + nuc * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbf1c7';
        ctx.beginPath();
        ctx.arc(-2, -2, 2.5, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Simple protoplasm center dot
        ctx.fillStyle = '#ebdbb2';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}
