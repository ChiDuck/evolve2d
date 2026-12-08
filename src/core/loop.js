// requestAnimationFrame game loop: simulation → world update → render → HUD.
import { AUTOSAVE_SEC, UI_REFRESH_SEC } from '../config/constants.js';
import { spawnRaid } from '../actions/raids.js';
import { saveGame } from './save.js';
import { session } from './session.js';
import { tickSimulation } from '../systems/simulation.js';
import { renderTopAndResources } from '../ui/hud.js';
import { renderActiveTab } from '../ui/tabs.js';
import { civWorld, initWeatherDrops, syncCivCitizens } from '../world/civ/civWorld.js';
import { renderCanvas } from '../world/renderer.js';
import { updateWorld } from '../world/update.js';

/** Wires the pure simulation to the 2D world. */
const simulationHooks = {
    onWeatherChange: initWeatherDrops,
    onPopulationGrow: () => {
        syncCivCitizens();
        session.uiDirty = true;
    },
    canRaid: () => civWorld.raiders.length === 0,
    onRaid: spawnRaid,
};

let lastTime = 0;
let uiTimer = 0;
let saveTimer = 0;

export function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.1, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    tickSimulation(dt, simulationHooks);
    updateWorld(dt);
    renderCanvas();

    // Refresh HUD smoothly (~4 times/sec) so buttons update affordability live
    uiTimer += dt;
    if (uiTimer >= UI_REFRESH_SEC || session.uiDirty) {
        uiTimer = 0;
        session.uiDirty = false;
        renderTopAndResources();
        if (session.activeTab !== 'log') renderActiveTab();
    }

    // Auto-save
    saveTimer += dt;
    if (saveTimer >= AUTOSAVE_SEC) {
        saveTimer = 0;
        saveGame(false);
    }

    requestAnimationFrame(gameLoop);
}

export function startLoop() {
    requestAnimationFrame(gameLoop);
}
