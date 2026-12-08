import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../../config/constants.js';
import { state } from '../../core/state.js';
import { WEATHERS } from '../../data/calendar.js';
import { JOBS_DEF } from '../../data/jobs.js';
import { view } from '../view.js';

export const civWorld = {
    tiles: [], // 2D array: 'grass','water','forest','rock','ore','cleared'
    camX: (MAP_COLS * TILE_SIZE) / 2,
    camY: (MAP_ROWS * TILE_SIZE) / 2,
    zoom: 1.0,
    citizens: [], // { x, y, tx, ty, job, color, bob, wait }
    raiders: [],  // { x, y, hp, maxHp, speed, hitFlash }
    weatherDrops: [],
    hoverTile: { gx: -1, gy: -1 },
    time: 0
};

// Seeded pseudo-random for nice deterministic-ish map generation
export function generateCivMap() {
    civWorld.tiles = [];
    const cx = Math.floor(MAP_COLS / 2);
    const cy = Math.floor(MAP_ROWS / 2);

    for (let y = 0; y < MAP_ROWS; y++) {
        const row = [];
        for (let x = 0; x < MAP_COLS; x++) {
            const dist = Math.hypot(x - cx, y - cy);
            if (x === 0 || y === 0 || x === MAP_COLS - 1 || y === MAP_ROWS - 1) {
                row.push('water');
            } else if (dist < 3.4) {
                row.push('grass'); // Central clearing for village
            } else if (x >= MAP_COLS - 3 && Math.abs(y - cy) < 5) {
                row.push('water'); // River / cove on east side
            } else {
                const r = Math.random();
                if (r < 0.24) row.push('forest');
                else if (r < 0.35) row.push('rock');
                else if (r < 0.40 && dist > 5) row.push('ore');
                else row.push('grass');
            }
        }
        civWorld.tiles.push(row);
    }
    // Place a town bonfire/center marker implicitly at (cx, cy)
    civWorld.camX = (cx + 0.5) * TILE_SIZE;
    civWorld.camY = (cy + 0.5) * TILE_SIZE;
    civWorld.zoom = 1.0;
}

export function syncCivCitizens() {
    const desired = Math.min(35, Math.floor(state.population));
    const jobPool = [];
    for (const j of JOBS_DEF) {
        const count = state.jobs[j.id] || 0;
        for (let i = 0; i < count; i++) jobPool.push(j.id);
    }
    while (jobPool.length < desired) jobPool.push('idle');

    const cx = (Math.floor(MAP_COLS / 2) + 0.5) * TILE_SIZE;
    const cy = (Math.floor(MAP_ROWS / 2) + 0.5) * TILE_SIZE;

    while (civWorld.citizens.length < desired) {
        civWorld.citizens.push({
            x: cx + (Math.random() - 0.5) * 80,
            y: cy + (Math.random() - 0.5) * 80,
            tx: cx, ty: cy,
            job: 'idle',
            bob: Math.random() * Math.PI * 2,
            wait: Math.random() * 1.5
        });
    }
    if (civWorld.citizens.length > desired) {
        civWorld.citizens.length = desired;
    }
    for (let i = 0; i < civWorld.citizens.length; i++) {
        civWorld.citizens[i].job = jobPool[i] || 'idle';
    }
}

export function initWeatherDrops() {
    civWorld.weatherDrops = [];
    const wId = WEATHERS[state.weatherIdx].id;
    const count = (wId === 'rain' || wId === 'storm') ? 90 : (wId === 'snow' ? 65 : 0);
    for (let i = 0; i < count; i++) {
        civWorld.weatherDrops.push({
            x: Math.random() * view.w,
            y: Math.random() * view.h,
            spd: wId === 'snow' ? (25 + Math.random() * 25) : (260 + Math.random() * 140),
            size: wId === 'snow' ? (2 + Math.random() * 3) : (10 + Math.random() * 8)
        });
    }
}
