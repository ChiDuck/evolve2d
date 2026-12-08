// Canonical 3-cadence simulation clock matching pmotschmann/Evolve (src/main.js, src/functions.js).
export const BASE_FAST_MS = 250;
export const MID_RATIO = 4; // 1s
export const LONG_RATIO = 20; // 5s = 1 in-game day
export const BASE_LONG_MS = BASE_FAST_MS * LONG_RATIO; // 5000ms
export const TIME_ACCEL_FACTOR = 2;
export const ATIME_THRESHOLD_MS = 120000; // 2 minutes
export const ATIME_MAX_DAYS = 11520; // 8h at 2x speed (8*60*60 / 2.5)
export const MAX_CATCHUP_PERIODS = LONG_RATIO * 12; // 1 minute (12 game days)

export function exceededATimeThreshold(state, currentTimestamp) {
    return (
        typeof state.stats.current === 'number' &&
        currentTimestamp - state.stats.current >= ATIME_THRESHOLD_MS
    );
}

export function addATime(state, currentTimestamp) {
    const hasCurrent = typeof state.stats.current === 'number';
    if (exceededATimeThreshold(state, currentTimestamp) || (hasCurrent && state.settings.at > 0)) {
        const timeDiff = currentTimestamp - state.stats.current;
        if (state.settings.at > ATIME_MAX_DAYS) {
            state.settings.at = 0;
        }
        if (timeDiff >= ATIME_THRESHOLD_MS) {
            state.settings.at += Math.floor(
                ((2 / 3) * timeDiff * TIME_ACCEL_FACTOR) / BASE_LONG_MS
            );
        }
        if (state.settings.at > ATIME_MAX_DAYS) {
            state.settings.at = ATIME_MAX_DAYS;
        }
        state.stats.current = currentTimestamp;
    } else if (!hasCurrent) {
        state.stats.current = currentTimestamp;
    }
    return state.settings.at;
}

export function getFastLoopPeriodMs(state) {
    const accelerated = state.settings.at > 0 && state.settings.atEnabled !== false;
    return accelerated ? BASE_FAST_MS / TIME_ACCEL_FACTOR : BASE_FAST_MS;
}

export function isAcceleratedActive(state) {
    return state.settings.at > 0 && state.settings.atEnabled !== false && !state.settings.pause;
}

export function createClockEngine({
    getState,
    onFastLoop = () => {},
    onMidLoop = () => {},
    onLongLoop = () => {},
    onAfterPeriods = () => {},
    workerFactory = null,
    now = () => Date.now(),
}) {
    let worker = null;
    let running = false;
    let loopTick = 0;

    function postWorker(msg) {
        if (worker) {
            worker.postMessage(msg);
        }
    }

    function start() {
        const state = getState();
        if (state.settings.pause) return;
        addATime(state, now());
        running = true;
        if (!worker && workerFactory) {
            worker = workerFactory();
            worker.addEventListener('message', (e) => {
                if (e.data && e.data.loop === 'main') {
                    stepPeriods(e.data.periods);
                }
            });
        }
        postWorker({ loop: 'start', period: getFastLoopPeriodMs(state) });
    }

    function stop() {
        running = false;
        postWorker({ loop: 'clear' });
    }

    function restart() {
        stop();
        start();
    }

    function setPaused(paused) {
        const state = getState();
        state.settings.pause = Boolean(paused);
        if (state.settings.pause) {
            state.stats.current = now();
            stop();
        } else {
            start();
        }
    }

    function setAcceleratedEnabled(enabled) {
        const state = getState();
        state.settings.atEnabled = Boolean(enabled);
        if (running && !state.settings.pause) {
            restart();
        }
    }

    function stepPeriods(periods = 1) {
        const state = getState();
        if (!running || state.settings.pause) return 0;

        let remaining = Math.min(periods, MAX_CATCHUP_PERIODS);
        let executed = 0;
        let restartNeeded = false;

        while (running && !state.settings.pause && remaining-- > 0) {
            ++loopTick;
            ++executed;
            const doMid = loopTick % MID_RATIO === 0;
            const doLong = loopTick % LONG_RATIO === 0;

            onFastLoop(state, BASE_FAST_MS / 1000);
            if (doMid) {
                onMidLoop(state);
            }
            if (doLong) {
                const ts = now();
                if (!state.settings.pause && exceededATimeThreshold(state, ts)) {
                    addATime(state, ts);
                    restartNeeded = true;
                }
                state.stats.current = ts;
                onLongLoop(state);

                if (state.settings.at > 0 && state.settings.atEnabled !== false) {
                    state.settings.at = Math.max(0, state.settings.at - 1);
                    if (state.settings.at === 0) {
                        restartNeeded = true;
                    }
                }
            }
            if (doMid && doLong) {
                loopTick = 0;
            }
        }

        if (restartNeeded && running && !state.settings.pause) {
            restart();
        }

        onAfterPeriods(state, executed);
        return executed;
    }

    function destroy() {
        stop();
        if (worker && typeof worker.terminate === 'function') {
            worker.terminate();
        }
        worker = null;
    }

    return {
        start,
        stop,
        restart,
        setPaused,
        setAcceleratedEnabled,
        stepPeriods,
        destroy,
        isRunning: () => running,
        getLoopTick: () => loopTick,
    };
}
