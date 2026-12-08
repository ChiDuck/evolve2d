import { appendLog, createFreshState, notifyState, replaceState, state } from '../core/state.js';
import {
    executePrehistoricAction,
    formDnaCanonical,
    gatherRnaCanonical,
} from '../systems/prehistoric.js';
import { PREHISTORIC_ACTION_MAP } from '../data/prehistoric.js';
import { GENUS_DEF, SPECIES_DEF } from '../data/species.js';
import { loc } from '../i18n/index.js';
import { AudioFX } from '../audio/audioFx.js';

export function cmdGatherRna(count = 1) {
    const gained = gatherRnaCanonical(state, count);
    if (gained > 0) {
        if (state.settings.sound) AudioFX.playPickup('C5');
        notifyState();
    }
    return gained;
}

export function cmdFormDna(count = 1) {
    const formed = formDnaCanonical(state, count);
    if (formed > 0) {
        if (state.settings.sound) AudioFX.playPickup('E5');
        notifyState();
    }
    return formed;
}

export function cmdBuyEvolution(actionId, rng = Math.random) {
    const res = executePrehistoricAction(state, actionId, rng);
    if (!res.ok) return res;

    if (res.sentience) {
        const sp = SPECIES_DEF[res.species];
        const gn = GENUS_DEF[res.genus];
        appendLog(
            state,
            'ui_log_sentience',
            [
                loc(sp.nameKey, null, state.settings.lang),
                loc(gn.nameKey, null, state.settings.lang),
            ],
            'milestone'
        );
        if (state.settings.sound) AudioFX.playEvolve();
    } else {
        const def = PREHISTORIC_ACTION_MAP[actionId];
        if (!def.repeatable) {
            appendLog(state, 'ui_log_evolved', [loc(def.titleKey, null, state.settings.lang)], 'evo');
            if (state.settings.sound) AudioFX.playEvolve();
        } else if (state.settings.sound) {
            AudioFX.playBuild();
        }
    }

    notifyState();
    return res;
}

export function cmdSetLang(lang) {
    if (lang !== 'vi' && lang !== 'en') return;
    state.settings.lang = lang;
    notifyState();
}

export function cmdSetDioramaMode(mode) {
    if (mode !== 'split' && mode !== 'strip' && mode !== 'expanded') return;
    state.settings.dioramaMode = mode;
    notifyState();
}

export function cmdToggleSound() {
    state.settings.sound = !state.settings.sound;
    AudioFX.enabled = state.settings.sound;
    notifyState();
}

export function cmdHardReset() {
    const fresh = createFreshState();
    fresh.settings.lang = state.settings.lang;
    fresh.settings.dioramaMode = state.settings.dioramaMode;
    fresh.settings.sound = state.settings.sound;
    appendLog(fresh, 'ui_log_start', [], 'info');
    replaceState(fresh);
}
