import { state } from '../core/state.js';
import { updateCivWorld } from './civ/updateCiv.js';
import { updateEffects } from './effects.js';
import { updateMicroWorld } from './micro/updateMicro.js';

export function updateWorld(dt) {
    updateEffects(dt);
    if (state.phase === 1) updateMicroWorld(dt);
    else updateCivWorld(dt);
}
