import { AudioFX } from '../audio/audioFx.js';
import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../config/constants.js';
import { emit } from '../core/events.js';
import { session } from '../core/session.js';
import { state } from '../core/state.js';
import { BUILDINGS_DEF } from '../data/buildings.js';
import { CRAFT_RECIPES } from '../data/recipes.js';
import { RESEARCH_DEF } from '../data/research.js';
import { canAfford, getBuildingCost, getPlasmidBonus, getSpeciesMod, recalculateEconomy, spendResources } from '../systems/economy.js';
import { addLog } from '../systems/log.js';
import { showToast } from '../ui/toast.js';
import { civWorld, syncCivCitizens } from '../world/civ/civWorld.js';
import { addFloatingText, spawnBurst } from '../world/effects.js';

export function findFreeGrassTile() {
    const cx = Math.floor(MAP_COLS / 2);
    const cy = Math.floor(MAP_ROWS / 2);
    const candidates = [];
    for (let y = 1; y < MAP_ROWS - 1; y++) {
        for (let x = 1; x < MAP_COLS - 1; x++) {
            if (x === cx && y === cy) continue; // Center campfire
            const t = civWorld.tiles[y][x];
            if (t === 'grass' || t === 'cleared') {
                const occupied = state.placedBuildings.some(b => b.gx === x && b.gy === y);
                if (!occupied) {
                    candidates.push({ x, y, d: Math.hypot(x - cx, y - cy) });
                }
            }
        }
    }
    candidates.sort((a, b) => a.d - b.d);
    return candidates[0] || null;
}

export function placeBuildingOnMap(typeId, gx, gy, free = false) {
    const def = BUILDINGS_DEF.find(b => b.id === typeId);
    if (!def) return false;

    const currentCount = state.buildings[typeId] || 0;
    if (def.maxCount && currentCount >= def.maxCount) {
        showToast(`Đã đạt số lượng tối đa của ${def.name}!`, '#fabd2f');
        return false;
    }

    const cost = getBuildingCost(def);
    if (!free && !canAfford(cost)) {
        showToast('Không đủ tài nguyên để xây dựng!', '#fb4934');
        return false;
    }

    // Validate tile
    if (gx === undefined || gy === undefined) {
        const slot = findFreeGrassTile();
        if (!slot) {
            showToast('Hết đất trống! Hãy chặt cây hoặc phá đá trên bản đồ.', '#fe8019');
            return false;
        }
        gx = slot.x;
        gy = slot.y;
    } else {
        const tile = civWorld.tiles[gy] && civWorld.tiles[gy][gx];
        const occupied = state.placedBuildings.some(b => b.gx === gx && b.gy === gy);
        const isCenter = gx === Math.floor(MAP_COLS / 2) && gy === Math.floor(MAP_ROWS / 2);
        if (!tile || tile === 'water' || occupied || isCenter) {
            showToast('Không thể xây trên ô này!', '#fb4934');
            return false;
        }
        // Clear trees/rocks automatically if building directly on them
        civWorld.tiles[gy][gx] = 'cleared';
    }

    if (!free) spendResources(cost);
    state.buildings[typeId] = currentCount + 1;
    state.placedBuildings.push({ id: `${typeId}_${Date.now()}_${Math.random()}`, type: typeId, gx, gy });

    const wx = (gx + 0.5) * TILE_SIZE;
    const wy = (gy + 0.5) * TILE_SIZE;
    spawnBurst(wx, wy, def.color, 14, true);
    addFloatingText(wx, wy - 12, `🔨 ${def.name}`, '#fabd2f', true);
    if (!free) {
        AudioFX.playBuild();
        addLog(`Đã xây dựng ${def.name} (#${state.buildings[typeId]}).`, 'info');
    }

    recalculateEconomy();
    session.uiDirty = true;
    emit('ui:renderAll');
    return true;
}

export function manualGatherCiv(type, worldX = null, worldY = null) {
    AudioFX.init();
    const mult = getPlasmidBonus() * (state.morale / 100);
    const wx = worldX !== null ? worldX : civWorld.camX;
    const wy = worldY !== null ? worldY : civWorld.camY;

    if (type === 'food') {
        const amt = 4 * mult * getSpeciesMod('food');
        state.res.food = Math.min(state.caps.food, state.res.food + amt);
        AudioFX.playPickup('G4');
        addFloatingText(wx, wy, `+${amt.toFixed(1)} 🌾`, '#b8bb26', true);
        spawnBurst(wx, wy, '#b8bb26', 6, true);
    } else if (type === 'lumber') {
        const amt = 3.5 * mult * getSpeciesMod('lumber');
        state.res.lumber = Math.min(state.caps.lumber, state.res.lumber + amt);
        AudioFX.playPickup('D4');
        addFloatingText(wx, wy, `+${amt.toFixed(1)} 🪵`, '#fe8019', true);
        spawnBurst(wx, wy, '#d65d0e', 6, true);
    } else if (type === 'stone') {
        const amt = 3 * mult * getSpeciesMod('stone');
        state.res.stone = Math.min(state.caps.stone, state.res.stone + amt);
        AudioFX.playPickup('C4');
        addFloatingText(wx, wy, `+${amt.toFixed(1)} 🪨`, '#d5c4a1', true);
        spawnBurst(wx, wy, '#a89984', 6, true);
    } else if (type === 'ore') {
        const cAmt = 2.5 * mult * getSpeciesMod('copper');
        const iAmt = 2.0 * mult * getSpeciesMod('iron');
        state.res.copper = Math.min(state.caps.copper, state.res.copper + cAmt);
        state.res.iron = Math.min(state.caps.iron, state.res.iron + iAmt);
        AudioFX.playPickup('F4');
        addFloatingText(wx, wy, `+${cAmt.toFixed(1)}🟠 +${iAmt.toFixed(1)}⛓️`, '#fabd2f', true);
        spawnBurst(wx, wy, '#fabd2f', 8, true);
    }
}

export function buyResearch(techId) {
    const def = RESEARCH_DEF.find(t => t.id === techId);
    if (!def || state.tech[techId]) return;
    if (!canAfford(def.cost)) return;

    spendResources(def.cost);
    state.tech[techId] = true;
    AudioFX.playEvolve();
    addLog(`🔬 Hoàn thành nghiên cứu: ${def.name}!`, 'good');
    showToast(`🔬 Đã mở khóa ${def.name}!`, '#83a598');

    recalculateEconomy();
    session.uiDirty = true;
    emit('ui:renderAll');
}

export function craftItem(recipeId, count = 1) {
    const rec = CRAFT_RECIPES.find(r => r.id === recipeId);
    if (!rec) return;
    const totalCost = {};
    for (const [k, v] of Object.entries(rec.cost)) totalCost[k] = v * count;
    if (!canAfford(totalCost)) {
        showToast('Không đủ nguyên liệu để chế tác!', '#fb4934');
        return;
    }
    spendResources(totalCost);
    state.res[rec.id] = (state.res[rec.id] || 0) + rec.yield * count;
    AudioFX.playPickup('B4');
    showToast(`Đã chế tác +${rec.yield * count} ${rec.name}`, '#d79921');
    session.uiDirty = true;
    emit('ui:renderAll');
}

export function adjustJob(jobId, delta) {
    const current = state.jobs[jobId] || 0;
    const assigned = Object.values(state.jobs).reduce((a, b) => a + b, 0);
    const idle = Math.max(0, Math.floor(state.population) - assigned);

    if (delta > 0) {
        if (idle <= 0) return;
        if (jobId === 'soldier') {
            const maxSoldiers = (state.buildings.barracks || 0) * 3;
            if (current >= maxSoldiers) {
                showToast(`Cần xây thêm Doanh Trại (Tối đa ${maxSoldiers} binh lính)!`, '#fb4934');
                return;
            }
        }
        state.jobs[jobId] = current + 1;
    } else {
        if (current <= 0) return;
        state.jobs[jobId] = current - 1;
    }
    AudioFX.playPickup('E4');
    syncCivCitizens();
    recalculateEconomy();
    session.uiDirty = true;
    emit('ui:renderAll');
}
