import { TILE_SIZE } from '../../config/constants.js';
import { BUILDINGS_DEF } from '../../data/buildings.js';
import { civWorld } from './civWorld.js';
import { ctx } from '../view.js';

export function drawCivBuilding(b) {
    const px = b.gx * TILE_SIZE;
    const py = b.gy * TILE_SIZE;
    const def = BUILDINGS_DEF.find(d => d.id === b.type);
    if (!def) return;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(px + 5, py + 8, TILE_SIZE - 8, TILE_SIZE - 10);

    if (b.type === 'farm') {
        ctx.fillStyle = '#6b4f2b';
        ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        // Swaying wheat rows
        ctx.strokeStyle = '#fabd2f';
        ctx.lineWidth = 2.5;
        const sway = Math.sin(civWorld.time * 3 + b.gx) * 1.5;
        for (let row = 0; row < 4; row++) {
            const ry = py + 10 + row * 8;
            ctx.beginPath();
            ctx.moveTo(px + 7, ry);
            ctx.lineTo(px + TILE_SIZE - 7 + sway, ry);
            ctx.stroke();
        }
    } else if (b.type === 'basic_housing' || b.type === 'cottage') {
        // Walls
        ctx.fillStyle = b.type === 'cottage' ? '#d5c4a1' : '#9c7853';
        ctx.fillRect(px + 8, py + 18, TILE_SIZE - 16, TILE_SIZE - 22);
        // Roof
        ctx.fillStyle = b.type === 'cottage' ? '#cc241d' : '#d79921';
        ctx.beginPath();
        ctx.moveTo(px + 4, py + 20);
        ctx.lineTo(px + TILE_SIZE / 2, py + 6);
        ctx.lineTo(px + TILE_SIZE - 4, py + 20);
        ctx.closePath();
        ctx.fill();
        // Door
        ctx.fillStyle = '#3c3836';
        ctx.fillRect(px + 19, py + 29, 6, 11);
    } else if (b.type === 'missile_silo') {
        ctx.fillStyle = '#504945';
        ctx.fillRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        ctx.fillStyle = '#1d2021';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 13, 0, Math.PI * 2); ctx.fill();
        // Rocket warhead tip
        ctx.fillStyle = '#fb4934';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fabd2f';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
    } else {
        // Stylized tile block with roof accent & icon
        ctx.fillStyle = '#3c3836';
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2;
        ctx.fillRect(px + 5, py + 6, TILE_SIZE - 10, TILE_SIZE - 12);
        ctx.strokeRect(px + 5, py + 6, TILE_SIZE - 10, TILE_SIZE - 12);
        // Top banner strip
        ctx.fillStyle = def.color;
        ctx.fillRect(px + 5, py + 6, TILE_SIZE - 10, 6);
        // Emoji icon centered
        ctx.font = '18px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.icon, px + TILE_SIZE / 2, py + TILE_SIZE / 2 + 3);
    }
}
