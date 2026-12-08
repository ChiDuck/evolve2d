import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../../config/constants.js';
import { session } from '../../core/session.js';
import { state } from '../../core/state.js';
import { WEATHERS } from '../../data/calendar.js';
import { SPECIES_LIST } from '../../data/species.js';
import { civWorld } from './civWorld.js';
import { drawCivBuilding } from './drawBuilding.js';
import { drawFloatingTexts, drawParticles } from '../effects.js';
import { ctx, view } from '../view.js';

export function renderCivWorld() {
    // Season background tint
    const seasonColors = [
        { grass: '#4f7343', grassAlt: '#486b3d', tree: '#689d6a' }, // Spring
        { grass: '#5d7c3c', grassAlt: '#547235', tree: '#79740e' }, // Summer
        { grass: '#7a6939', grassAlt: '#6f5f32', tree: '#d65d0e' }, // Autumn
        { grass: '#6e7b7e', grassAlt: '#657275', tree: '#83a598' }  // Winter
    ];
    const pal = seasonColors[state.seasonIdx] || seasonColors[0];

    ctx.fillStyle = '#1e3a4c';
    ctx.fillRect(0, 0, view.w, view.h);

    // Apply Camera Transform
    ctx.save();
    ctx.translate(view.w / 2, view.h / 2);
    ctx.scale(civWorld.zoom, civWorld.zoom);
    ctx.translate(-civWorld.camX, -civWorld.camY);

    // Draw Terrain Tiles
    for (let y = 0; y < MAP_ROWS; y++) {
        for (let x = 0; x < MAP_COLS; x++) {
            const t = civWorld.tiles[y][x];
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            if (t === 'water') {
                const wave = Math.sin(civWorld.time * 2 + x * 0.7 + y * 0.5) * 4;
                ctx.fillStyle = '#244d61';
                ctx.fillRect(px, py, TILE_SIZE + 0.5, TILE_SIZE + 0.5);
                ctx.fillStyle = 'rgba(131, 165, 152, 0.25)';
                ctx.fillRect(px + 8 + wave, py + 16, 16, 3);
                continue;
            }

            // Grass base
            ctx.fillStyle = (x + y) % 2 === 0 ? pal.grass : pal.grassAlt;
            ctx.fillRect(px, py, TILE_SIZE + 0.5, TILE_SIZE + 0.5);

            // Subtle tile border when in build mode
            if (session.buildModeType) {
                ctx.strokeStyle = 'rgba(251, 241, 199, 0.14)';
                ctx.lineWidth = 1;
                ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
            }

            // Natural features
            if (t === 'forest') {
                const sway = Math.sin(civWorld.time * 2.2 + x + y) * 1.6;
                // Tree trunk
                ctx.fillStyle = '#50392a';
                ctx.fillRect(px + 19, py + 24, 6, 12);
                // Canopy
                ctx.fillStyle = pal.tree;
                ctx.beginPath();
                ctx.arc(px + 22 + sway, py + 19, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(251, 241, 199, 0.12)';
                ctx.beginPath();
                ctx.arc(px + 18 + sway, py + 15, 5, 0, Math.PI * 2);
                ctx.fill();
            } else if (t === 'rock') {
                ctx.fillStyle = '#7c6f64';
                ctx.beginPath();
                ctx.moveTo(px + 10, py + 32);
                ctx.lineTo(px + 18, py + 14);
                ctx.lineTo(px + 33, py + 18);
                ctx.lineTo(px + 36, py + 33);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#a89984';
                ctx.beginPath();
                ctx.moveTo(px + 18, py + 14);
                ctx.lineTo(px + 26, py + 22);
                ctx.lineTo(px + 33, py + 18);
                ctx.closePath();
                ctx.fill();
            } else if (t === 'ore') {
                ctx.fillStyle = '#665c54';
                ctx.beginPath();
                ctx.arc(px + 22, py + 24, 13, 0, Math.PI * 2);
                ctx.fill();
                // Copper & iron sparkles
                ctx.fillStyle = '#fe8019';
                ctx.fillRect(px + 15, py + 19, 5, 5);
                ctx.fillStyle = '#fabd2f';
                ctx.fillRect(px + 24, py + 24, 5, 4);
            }
        }
    }

    // Central Town Square / Campfire
    const cx = Math.floor(MAP_COLS / 2) * TILE_SIZE;
    const cy = Math.floor(MAP_ROWS / 2) * TILE_SIZE;
    ctx.fillStyle = '#8b7765';
    ctx.beginPath();
    ctx.arc(cx + TILE_SIZE / 2, cy + TILE_SIZE / 2, 18, 0, Math.PI * 2);
    ctx.fill();
    // Animated fire / monument glow
    const flicker = Math.sin(civWorld.time * 12) * 2;
    ctx.fillStyle = '#fe8019';
    ctx.beginPath();
    ctx.arc(cx + TILE_SIZE / 2, cy + TILE_SIZE / 2, 7 + flicker * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fabd2f';
    ctx.beginPath();
    ctx.arc(cx + TILE_SIZE / 2, cy + TILE_SIZE / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    // Draw Placed 2D Buildings
    for (const b of state.placedBuildings) {
        drawCivBuilding(b);
    }

    // Build mode hover preview
    if (session.buildModeType && civWorld.hoverTile.gx >= 0) {
        const { gx, gy } = civWorld.hoverTile;
        if (gy >= 0 && gy < MAP_ROWS && gx >= 0 && gx < MAP_COLS) {
            const tile = civWorld.tiles[gy][gx];
            const occupied = state.placedBuildings.some(b => b.gx === gx && b.gy === gy);
            const valid = tile !== 'water' && !occupied && !(gx === Math.floor(MAP_COLS / 2) && gy === Math.floor(MAP_ROWS / 2));
            ctx.fillStyle = valid ? 'rgba(184, 187, 38, 0.4)' : 'rgba(251, 73, 52, 0.45)';
            ctx.strokeStyle = valid ? '#b8bb26' : '#fb4934';
            ctx.lineWidth = 2;
            ctx.fillRect(gx * TILE_SIZE, gy * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            ctx.strokeRect(gx * TILE_SIZE, gy * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
    }

    // Draw Animated 2D Citizens
    const spColor = (state.species && SPECIES_LIST[state.species].color) || '#83a598';
    for (const c of civWorld.citizens) {
        const hop = Math.abs(Math.sin(c.bob)) * 3;
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(c.x, c.y + 6, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        // Body
        ctx.fillStyle = c.job === 'soldier' ? '#cc241d' : (c.job === 'professor' ? '#458588' : spColor);
        ctx.beginPath(); ctx.arc(c.x, c.y - hop, 5.5, 0, Math.PI * 2); ctx.fill();
        // Head
        ctx.fillStyle = '#fbf1c7';
        ctx.beginPath(); ctx.arc(c.x, c.y - 6 - hop, 3.8, 0, Math.PI * 2); ctx.fill();
        // Helmet for soldier
        if (c.job === 'soldier') {
            ctx.fillStyle = '#fabd2f';
            ctx.fillRect(c.x - 4, c.y - 11 - hop, 8, 3);
        }
    }

    // Draw Raiders
    for (const r of civWorld.raiders) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(r.x, r.y + 7, 7, 3, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = r.hitFlash > 0 ? '#fbf1c7' : '#cc241d';
        ctx.strokeStyle = '#1d2021';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // HP Bar
        const pct = Math.max(0, r.hp / r.maxHp);
        ctx.fillStyle = '#1d2021';
        ctx.fillRect(r.x - 12, r.y - 15, 24, 4);
        ctx.fillStyle = '#fb4934';
        ctx.fillRect(r.x - 12, r.y - 15, 24 * pct, 4);
    }

    // World-space particles & floating texts
    drawParticles(true);
    drawFloatingTexts(true);

    ctx.restore();

    // Screen-space Weather Overlay (Rain / Snow)
    const wId = WEATHERS[state.weatherIdx].id;
    if (wId === 'rain' || wId === 'storm') {
        ctx.strokeStyle = 'rgba(131, 165, 152, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const d of civWorld.weatherDrops) {
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 4, d.y + d.size);
        }
        ctx.stroke();
    } else if (wId === 'snow') {
        ctx.fillStyle = 'rgba(251, 241, 199, 0.72)';
        for (const d of civWorld.weatherDrops) {
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.size * 0.6, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
