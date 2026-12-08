import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../../config/constants.js';
import { state } from '../../core/state.js';
import { WEATHERS } from '../../data/calendar.js';
import { keys } from '../../input/pointer.js';
import { getSpeciesMod } from '../../systems/economy.js';
import { addLog } from '../../systems/log.js';
import { civWorld } from './civWorld.js';
import { addFloatingText, spawnBurst } from '../effects.js';
import { view } from '../view.js';

export function updateCivWorld(dt) {
    civWorld.time += dt;

    // Keyboard camera pan
    const panSpd = 260 / civWorld.zoom;
    if (keys['ArrowUp'] || keys['KeyW']) civWorld.camY -= panSpd * dt;
    if (keys['ArrowDown'] || keys['KeyS']) civWorld.camY += panSpd * dt;
    if (keys['ArrowLeft'] || keys['KeyA']) civWorld.camX -= panSpd * dt;
    if (keys['ArrowRight'] || keys['KeyD']) civWorld.camX += panSpd * dt;

    // Clamp camera
    const worldW = MAP_COLS * TILE_SIZE;
    const worldH = MAP_ROWS * TILE_SIZE;
    civWorld.camX = Math.max(80, Math.min(worldW - 80, civWorld.camX));
    civWorld.camY = Math.max(80, Math.min(worldH - 80, civWorld.camY));

    const centerX = (Math.floor(MAP_COLS / 2) + 0.5) * TILE_SIZE;
    const centerY = (Math.floor(MAP_ROWS / 2) + 0.5) * TILE_SIZE;

    // Update Citizens walking to their workplaces or chasing raiders
    for (const c of civWorld.citizens) {
        c.bob += dt * 7;

        // Soldiers intercept raiders!
        if (c.job === 'soldier' && civWorld.raiders.length > 0) {
            const target = civWorld.raiders[0];
            const dx = target.x - c.x;
            const dy = target.y - c.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 16) {
                c.x += (dx / dist) * 62 * dt;
                c.y += (dy / dist) * 62 * dt;
            } else {
                const dmg = 26 * getSpeciesMod('combat') * dt;
                target.hp -= dmg;
                target.hitFlash = 0.12;
            }
            continue;
        }

        if (c.wait > 0) {
            c.wait -= dt;
            continue;
        }

        const dx = c.tx - c.x;
        const dy = c.ty - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) {
            c.wait = 1.2 + Math.random() * 2.2;
            // Pick next target based on job
            const targetBldg = pickWorkplaceForJob(c.job);
            if (targetBldg && Math.random() < 0.72) {
                c.tx = (targetBldg.gx + 0.5) * TILE_SIZE + (Math.random() - 0.5) * 18;
                c.ty = (targetBldg.gy + 0.5) * TILE_SIZE + (Math.random() - 0.5) * 18;
            } else {
                c.tx = centerX + (Math.random() - 0.5) * 180;
                c.ty = centerY + (Math.random() - 0.5) * 140;
            }
        } else {
            c.x += (dx / dist) * 34 * dt;
            c.y += (dy / dist) * 34 * dt;
        }
    }

    // Update Raiders
    for (let i = civWorld.raiders.length - 1; i >= 0; i--) {
        const r = civWorld.raiders[i];
        if (r.hitFlash > 0) r.hitFlash -= dt;

        if (r.hp <= 0) {
            spawnBurst(r.x, r.y, '#fb4934', 12, true);
            const lootMoney = 18 + Math.floor(Math.random() * 20);
            const lootKnow = 6 + Math.floor(Math.random() * 8);
            state.res.money = Math.min(state.caps.money, state.res.money + lootMoney);
            state.res.knowledge = Math.min(state.caps.knowledge, state.res.knowledge + lootKnow);
            addFloatingText(r.x, r.y, `+$${lootMoney} +${lootKnow}📘`, '#fabd2f', true);
            civWorld.raiders.splice(i, 1);
            if (civWorld.raiders.length === 0) {
                document.getElementById('ui-raid-banner').classList.add('hidden');
                addLog('🛡️ Làng đã đẩy lùi thành công đợt tấn công!', 'good');
            }
            continue;
        }

        const dx = centerX - r.x;
        const dy = centerY - r.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 26) {
            r.x += (dx / dist) * r.speed * dt;
            r.y += (dy / dist) * r.speed * dt;
        } else {
            // Raider steals a little food/money and vanishes if undefended
            const stolen = Math.min(state.res.food, 12);
            state.res.food -= stolen;
            addFloatingText(r.x, r.y, `-${stolen.toFixed(0)} 🌾 Bị cướp!`, '#fb4934', true);
            spawnBurst(r.x, r.y, '#fb4934', 10, true);
            civWorld.raiders.splice(i, 1);
            if (civWorld.raiders.length === 0) {
                document.getElementById('ui-raid-banner').classList.add('hidden');
            }
        }
    }

    // Weather drops
    const wId = WEATHERS[state.weatherIdx].id;
    for (const d of civWorld.weatherDrops) {
        d.y += d.spd * dt;
        d.x += (wId === 'snow' ? Math.sin(civWorld.time * 2 + d.y * 0.02) * 20 : -55) * dt;
        if (d.y > view.h + 10) { d.y = -10; d.x = Math.random() * (view.w + 100); }
        if (d.x < -20) d.x = view.w + 20;
    }
}

export function pickWorkplaceForJob(job) {
    const map = {
        farmer: 'farm', lumberjack: 'lumber_yard', quarry: 'rock_quarry',
        miner: 'mine', professor: 'university', soldier: 'barracks', craftsman: 'smelter'
    };
    const targetType = map[job];
    if (!targetType) return null;
    const list = state.placedBuildings.filter(b => b.type === targetType);
    if (list.length === 0) return null;
    return list[Math.floor(Math.random() * list.length)];
}
