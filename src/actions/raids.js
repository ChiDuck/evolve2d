import { AudioFX } from '../audio/audioFx.js';
import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../config/constants.js';
import { state } from '../core/state.js';
import { addLog } from '../systems/log.js';
import { civWorld } from '../world/civ/civWorld.js';

// --- RAIDS & COMBAT ON 2D MAP ---
export function spawnRaid() {
    const count = 2 + Math.floor(state.population / 5);
    const edge = Math.floor(Math.random() * 3); // top, left, bottom
    for (let i = 0; i < count; i++) {
        let x, y;
        if (edge === 0) { x = (3 + Math.random() * (MAP_COLS - 6)) * TILE_SIZE; y = TILE_SIZE * 1.2; }
        else if (edge === 1) { x = TILE_SIZE * 1.2; y = (2 + Math.random() * (MAP_ROWS - 4)) * TILE_SIZE; }
        else { x = (3 + Math.random() * (MAP_COLS - 6)) * TILE_SIZE; y = (MAP_ROWS - 1.5) * TILE_SIZE; }
        civWorld.raiders.push({
            x, y,
            hp: 45 + state.population * 3,
            maxHp: 45 + state.population * 3,
            speed: 24 + Math.random() * 10,
            hitFlash: 0
        });
    }
    addLog(`⚔️ Cảnh báo! ${count} tên cướp đang tiến về phía ngôi làng!`, 'danger');
    document.getElementById('ui-raid-banner').classList.remove('hidden');
    AudioFX.playHit();
}
