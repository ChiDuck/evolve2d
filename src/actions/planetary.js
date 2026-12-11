import { notifyState, state } from '../core/state.js';
import { AudioFX } from '../audio/audioFx.js';
import {
    assignCraftsman,
    assignJob,
    craftResourceCanonical,
    gatherResourceCanonical,
    setDefaultJob,
} from '../systems/planetaryEconomy.js';

export function cmdGatherResource(resId, count = 1) {
    const gained = gatherResourceCanonical(state, resId, count);
    if (gained > 0) {
        if (state.settings.sound) AudioFX.playPickup('D5');
        notifyState();
    }
    return gained;
}

export function cmdCraftResource(recipeId, count = 1) {
    const crafted = craftResourceCanonical(state, recipeId, count);
    if (crafted > 0) {
        if (state.settings.sound) AudioFX.playBuild();
        notifyState();
    }
    return crafted;
}

export function cmdAssignJob(jobId, delta) {
    const moved = assignJob(state, jobId, delta);
    if (moved !== 0) {
        if (state.settings.sound) AudioFX.playPickup('F5');
        notifyState();
    }
    return moved;
}

export function cmdAssignCraftsman(recipeId, delta) {
    const moved = assignCraftsman(state, recipeId, delta);
    if (moved !== 0) {
        if (state.settings.sound) AudioFX.playPickup('G5');
        notifyState();
    }
    return moved;
}

export function cmdSetDefaultJob(jobId) {
    const ok = setDefaultJob(state, jobId);
    if (ok) {
        if (state.settings.sound) AudioFX.playPickup('A5');
        notifyState();
    }
    return ok;
}
