// Entry point: wires modules together and starts the game.
import './styles/main.css';
import { on } from './core/events.js';
import { startLoop } from './core/loop.js';
import { loadGame } from './core/save.js';
import { bindEvents } from './input/bindings.js';
import { recalculateEconomy } from './systems/economy.js';
import { renderAllUI } from './ui/tabs.js';
import { renderLogTab } from './ui/tabs/logTab.js';
import { initView, resizeCanvas } from './world/view.js';
import { initMicroWorld } from './world/micro/microWorld.js';

function boot() {
    initView();
    on('ui:renderAll', renderAllUI);
    on('log:added', renderLogTab);

    bindEvents();
    resizeCanvas();
    if (!loadGame()) {
        initMicroWorld();
        recalculateEconomy();
    }
    renderAllUI();
    renderLogTab();
    startLoop();
}

window.addEventListener('load', boot);
