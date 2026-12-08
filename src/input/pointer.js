import { AudioFX } from '../audio/audioFx.js';
import { TILE_SIZE } from '../config/constants.js';
import { state } from '../core/state.js';
import { handleCivMapClick } from './civMapClick.js';
import { screenToWorld } from '../world/camera.js';
import { civWorld } from '../world/civ/civWorld.js';
import { canvas } from '../world/view.js';

// Input state
export const keys = {};

export const pointer = { x: 0, y: 0, down: false, dragStartX: 0, dragStartY: 0, dragged: false, active: false };

export function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
}

export function handleCanvasDown(evt) {
    AudioFX.init();
    const pos = getCanvasCoords(evt);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    pointer.active = true;
    pointer.dragStartX = pos.x;
    pointer.dragStartY = pos.y;
    pointer.dragged = false;
}

export function handleCanvasMove(evt) {
    const pos = getCanvasCoords(evt);
    if (state.phase === 1) {
        pointer.x = pos.x;
        pointer.y = pos.y;
        pointer.active = true;
    } else {
        // Phase 2 hover & camera drag
        const { wx, wy } = screenToWorld(pos.x, pos.y);
        civWorld.hoverTile.gx = Math.floor(wx / TILE_SIZE);
        civWorld.hoverTile.gy = Math.floor(wy / TILE_SIZE);

        if (pointer.down) {
            const dx = pos.x - pointer.x;
            const dy = pos.y - pointer.y;
            if (Math.hypot(pos.x - pointer.dragStartX, pos.y - pointer.dragStartY) > 6) {
                pointer.dragged = true;
            }
            civWorld.camX -= dx / civWorld.zoom;
            civWorld.camY -= dy / civWorld.zoom;
        }
        pointer.x = pos.x;
        pointer.y = pos.y;
    }
}

export function handleCanvasUp() {
    if (!pointer.down) return;
    pointer.down = false;

    if (state.phase === 2 && !pointer.dragged) {
        handleCivMapClick(pointer.x, pointer.y);
    }
}
