import { AudioFX } from '../audio/audioFx.js';
import { MAP_COLS, MAP_ROWS, TILE_SIZE, ZOOM_MAX, ZOOM_MIN } from '../config/constants.js';
import { saveGame } from '../core/save.js';
import { session } from '../core/session.js';
import { state } from '../core/state.js';
import { setBuildMode } from './buildMode.js';
import { handleCanvasDown, handleCanvasMove, handleCanvasUp, keys, pointer } from './pointer.js';
import { renderTopAndResources } from '../ui/hud.js';
import { closeModal } from '../ui/modal.js';
import { openSettingsModal } from '../ui/modals/settingsModal.js';
import { switchTab } from '../ui/tabs.js';
import { renderLogTab } from '../ui/tabs/logTab.js';
import { civWorld } from '../world/civ/civWorld.js';
import { canvas, resizeCanvas } from '../world/view.js';

export function bindEvents() {
    window.addEventListener('resize', resizeCanvas);

    // Keyboard
    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if (e.code === 'Escape' && session.buildModeType) setBuildMode(null);
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    // Canvas Mouse & Touch
    canvas.addEventListener('mousedown', handleCanvasDown);
    window.addEventListener('mousemove', handleCanvasMove);
    window.addEventListener('mouseup', handleCanvasUp);
    canvas.addEventListener('mouseleave', () => { pointer.active = false; civWorld.hoverTile = { gx: -1, gy: -1 }; });

    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); handleCanvasDown(e); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); handleCanvasMove(e); }, { passive: false });
    canvas.addEventListener('touchend', (e) => { e.preventDefault(); handleCanvasUp(e); pointer.active = false; }, { passive: false });

    // Mouse wheel zoom in Phase 2
    canvas.addEventListener('wheel', (e) => {
        if (state.phase !== 2) return;
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        civWorld.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, civWorld.zoom + delta));
    }, { passive: false });

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => switchTab(btn.dataset.tab);
    });

    // Header buttons
    document.getElementById('btn-speed').onclick = () => {
        state.speed = state.speed === 1 ? 2 : 1;
        renderTopAndResources();
    };
    document.getElementById('btn-sound').onclick = (e) => {
        AudioFX.enabled = !AudioFX.enabled;
        e.target.textContent = AudioFX.enabled ? '🔊' : '🔇';
    };
    document.getElementById('btn-save').onclick = () => saveGame(true);
    document.getElementById('btn-reset-menu').onclick = openSettingsModal;
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('btn-clear-log').onclick = () => { state.logs = []; renderLogTab(); };
    document.getElementById('btn-cancel-build').onclick = () => setBuildMode(null);

    // Camera controls
    document.getElementById('btn-zoom-in').onclick = () => { civWorld.zoom = Math.min(ZOOM_MAX, civWorld.zoom + 0.15); };
    document.getElementById('btn-zoom-out').onclick = () => { civWorld.zoom = Math.max(ZOOM_MIN, civWorld.zoom - 0.15); };
    document.getElementById('btn-cam-center').onclick = () => {
        civWorld.camX = (Math.floor(MAP_COLS / 2) + 0.5) * TILE_SIZE;
        civWorld.camY = (Math.floor(MAP_ROWS / 2) + 0.5) * TILE_SIZE;
        civWorld.zoom = 1.0;
    };
}
