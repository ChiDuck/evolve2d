import { manualGatherCiv, placeBuildingOnMap } from '../actions/civ.js';
import { AudioFX } from '../audio/audioFx.js';
import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../config/constants.js';
import { session } from '../core/session.js';
import { state } from '../core/state.js';
import { BUILDINGS_DEF } from '../data/buildings.js';
import { setBuildMode } from './buildMode.js';
import { canAfford, getBuildingCost, getSpeciesMod } from '../systems/economy.js';
import { screenToWorld } from '../world/camera.js';
import { civWorld } from '../world/civ/civWorld.js';
import { addFloatingText, spawnBurst } from '../world/effects.js';

export function handleCivMapClick(sx, sy) {
    const { wx, wy } = screenToWorld(sx, sy);

    // 1. Check click on raiders first!
    for (const r of civWorld.raiders) {
        if (Math.hypot(wx - r.x, wy - r.y) < 26) {
            r.hp -= 24 * getSpeciesMod('combat');
            r.hitFlash = 0.16;
            AudioFX.playHit();
            spawnBurst(r.x, r.y, '#fabd2f', 7, true);
            addFloatingText(r.x, r.y - 12, '⚔️ Đánh!', '#fabd2f', true);
            return;
        }
    }

    const gx = Math.floor(wx / TILE_SIZE);
    const gy = Math.floor(wy / TILE_SIZE);
    if (gx < 0 || gy < 0 || gx >= MAP_COLS || gy >= MAP_ROWS) return;

    // 2. If in Build Mode, place building on clicked tile
    if (session.buildModeType) {
        const ok = placeBuildingOnMap(session.buildModeType, gx, gy, false);
        if (ok) {
            // Stay in build mode only if user can still afford another
            const def = BUILDINGS_DEF.find(b => b.id === session.buildModeType);
            if (!def || !canAfford(getBuildingCost(def))) {
                setBuildMode(null);
            }
        }
        return;
    }

    // 3. Otherwise click terrain or building to manually gather!
    const tile = civWorld.tiles[gy][gx];
    const bldg = state.placedBuildings.find(b => b.gx === gx && b.gy === gy);

    if (bldg) {
        if (bldg.type === 'farm') manualGatherCiv('food', wx, wy);
        else if (bldg.type === 'lumber_yard') manualGatherCiv('lumber', wx, wy);
        else if (bldg.type === 'rock_quarry') manualGatherCiv('stone', wx, wy);
        else if (bldg.type === 'mine') manualGatherCiv('ore', wx, wy);
        else {
            addFloatingText(wx, wy, '✨ Tăng tốc!', '#83a598', true);
            state.res.money = Math.min(state.caps.money, state.res.money + 3);
            AudioFX.playPickup('C5');
        }
    } else if (tile === 'forest') {
        manualGatherCiv('lumber', wx, wy);
    } else if (tile === 'rock') {
        manualGatherCiv('stone', wx, wy);
    } else if (tile === 'ore') {
        manualGatherCiv('ore', wx, wy);
    } else if (tile === 'grass' || tile === 'cleared') {
        manualGatherCiv('food', wx, wy);
    }
}
