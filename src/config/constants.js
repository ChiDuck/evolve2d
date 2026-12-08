// Global tuning constants shared across modules.

/** localStorage key. Keep stable: changing it orphans existing saves. */
export const SAVE_KEY = 'evolve_2d_save_v1';

// Phase 2 civilization map (tile grid)
export const MAP_COLS = 24;
export const MAP_ROWS = 16;
export const TILE_SIZE = 44;

// Calendar: 1 in-game day = DAY_SECONDS real seconds at 1x speed
export const DAY_SECONDS = 4.5;
export const DAYS_PER_SEASON = 20;

// Camera zoom limits (Phase 2)
export const ZOOM_MIN = 0.65;
export const ZOOM_MAX = 1.85;

// Loop timings
export const UI_REFRESH_SEC = 0.25;
export const AUTOSAVE_SEC = 15;

export const MAX_LOGS = 60;
