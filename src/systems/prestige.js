import { state } from '../core/state.js';

// --- M.A.D. PRESTIGE RESET ---
export function calculateMadPlasmids() {
    const totalBuildings = Object.values(state.buildings).reduce((a, b) => a + b, 0);
    const totalTech = Object.keys(state.tech).length;
    return Math.max(15, Math.floor(state.population * 1.8 + totalBuildings * 1.2 + totalTech * 2.5));
}
