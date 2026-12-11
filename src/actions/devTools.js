import { appendLog, notifyState, state } from '../core/state.js';
import {
    devAddAcceleratedDays,
    devAddCitizens,
    devBoostCellular,
    devFillResources,
    devJumpToGenusFork,
    devJumpToSentienceReady,
    devTriggerEvent,
    devTriggerSentienceNow,
    devUnlockEra,
} from '../systems/devTools.js';
import { GENUS_DEF, SPECIES_DEF } from '../data/species.js';
import { loc } from '../i18n/index.js';

export function createDevActions(clock) {
    return {
        onDevFillResources() {
            if (devFillResources(state)) notifyState();
        },
        onDevBoostCellular() {
            if (devBoostCellular(state)) notifyState();
        },
        onDevAddAT(days = 120) {
            devAddAcceleratedDays(state, days);
            if (clock && !state.settings.pause) clock.restart();
            notifyState();
        },
        onDevTimeWarp(seconds = 30) {
            if (clock && !state.settings.pause) {
                clock.stepPeriods(seconds * 4);
            }
            notifyState();
        },
        onDevJumpGenusFork() {
            if (devJumpToGenusFork(state)) notifyState();
        },
        onDevJumpSentienceReady(genusId) {
            if (devJumpToSentienceReady(state, genusId)) notifyState();
        },
        onDevTriggerSentience(genusId) {
            const res = devTriggerSentienceNow(state, genusId);
            if (res.ok && res.sentience) {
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
                notifyState();
            }
            return res;
        },
        onDevAddCitizens(count = 5) {
            if (devAddCitizens(state, count)) notifyState();
        },
        onDevUnlockEra(era) {
            if (devUnlockEra(state, era)) notifyState();
        },
        onDevTriggerEvent(eventId) {
            const res = devTriggerEvent(state, eventId);
            if (res.ok) notifyState();
            return res;
        },
    };
}
