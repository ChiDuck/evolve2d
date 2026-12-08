import { MAX_LOGS } from '../config/constants.js';
import { emit } from '../core/events.js';
import { state } from '../core/state.js';

export function addLog(text, type = 'info') {
    const stamp = `N${state.year}·Ng${state.day}`;
    state.logs.unshift({ time: stamp, text, type });
    if (state.logs.length > MAX_LOGS) state.logs.pop();
    emit('log:added');
}
