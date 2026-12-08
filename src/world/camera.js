import { civWorld } from './civ/civWorld.js';
import { view } from './view.js';

export function screenToWorld(sx, sy) {
    return {
        wx: (sx - view.w / 2) / civWorld.zoom + civWorld.camX,
        wy: (sy - view.h / 2) / civWorld.zoom + civWorld.camY
    };
}
