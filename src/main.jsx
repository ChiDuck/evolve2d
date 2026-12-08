import './styles/main.css';
import { render } from 'preact';
import { appendLog, notifyState, replaceState, state } from './core/state.js';
import { createClockEngine } from './core/clock.js';
import {
    exportSaveString,
    importSaveString,
    loadFromStorage,
    saveToStorage,
} from './core/save.js';
import {
    tickPrehistoricFast,
    tickPrehistoricLong,
    tickPrehistoricMid,
} from './systems/prehistoric.js';
import {
    cmdBuyEvolution,
    cmdFormDna,
    cmdGatherRna,
    cmdHardReset,
    cmdSetDioramaMode,
    cmdSetLang,
    cmdToggleSound,
} from './actions/prehistoric.js';
import { AudioFX } from './audio/audioFx.js';
import { isDevModeEnabled } from './core/env.js';
import { createDevActions } from './actions/devTools.js';
import { App } from './ui/App.jsx';

// Boot state from localStorage or start fresh
const loaded = loadFromStorage();
if (loaded) {
    replaceState(loaded);
} else {
    appendLog(state, 'ui_log_start', [], 'info');
}
AudioFX.enabled = state.settings.sound;

const clock = createClockEngine({
    getState: () => state,
    onFastLoop: (s, dtSec) => tickPrehistoricFast(s, dtSec),
    onMidLoop: (s) => tickPrehistoricMid(s),
    onLongLoop: (s) => {
        tickPrehistoricLong(s);
        saveToStorage(s);
    },
    onAfterPeriods: () => notifyState(),
    workerFactory: () =>
        new Worker(new URL('./core/heartbeat.worker.js', import.meta.url), {
            type: 'module',
        }),
});

const actions = {
    onGatherRna: (count = 1) => cmdGatherRna(count),
    onFormDna: (count = 1) => cmdFormDna(count),
    onBuyEvolution: (id) => cmdBuyEvolution(id),
    onSetLang: (lang) => {
        cmdSetLang(lang);
        saveToStorage(state);
    },
    onSetDioramaMode: (mode) => {
        cmdSetDioramaMode(mode);
        saveToStorage(state);
    },
    onToggleSound: () => {
        cmdToggleSound();
        saveToStorage(state);
    },
    onTogglePause: () => {
        clock.setPaused(!state.settings.pause);
        notifyState();
    },
    onToggleAccelerated: () => {
        clock.setAcceleratedEnabled(state.settings.atEnabled === false);
        notifyState();
    },
    onSaveNow: () => saveToStorage(state),
    onExport: () => exportSaveString(state),
    onImport: (raw) => {
        const next = importSaveString(raw);
        clock.stop();
        replaceState(next);
        AudioFX.enabled = state.settings.sound;
        saveToStorage(state);
        if (!state.settings.pause) clock.start();
    },
    onHardReset: () => {
        cmdHardReset();
        saveToStorage(state);
        if (!state.settings.pause) clock.restart();
    },
};

const devMode = isDevModeEnabled();
const devActions = devMode ? createDevActions(clock) : {};

render(
    <App actions={actions} devMode={devMode} devActions={devActions} />,
    document.getElementById('app')
);

if (!state.settings.pause) {
    clock.start();
}
