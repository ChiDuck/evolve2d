// Drift-free heartbeat Web Worker mirroring pmotschmann/Evolve (evolve/evolve.js).
const LOOP_N = 80;
let loopInterval = 250;
let loopHist = new Array(LOOP_N).fill(0);
let loopIdx = 0;
let loopSkew = 0;
let loopTargTs = 0;
let timerId = null;
let loopRun = false;

self.addEventListener('message', (e) => {
    const data = e.data;
    if (!data) return;
    switch (data.loop) {
        case 'start':
            loopInterval = data.period;
            loopHist = new Array(LOOP_N).fill(0);
            loopIdx = 0;
            loopSkew = 0;
            loopRun = true;
            loopTargTs = performance.now() + loopInterval;
            clearTimeout(timerId);
            timerId = setTimeout(lowDriftTimer, loopInterval);
            break;
        case 'clear':
            loopRun = false;
            clearTimeout(timerId);
            timerId = null;
            break;
    }
});

function lowDriftTimer() {
    const ts = performance.now();
    const jitter = ts - loopTargTs;
    let periods = 1;

    if (jitter > loopInterval) {
        periods += Math.floor(jitter / loopInterval);
        loopSkew -= loopHist[loopIdx];
        loopHist[loopIdx] = 0;
        loopTargTs = ts + loopInterval;
    } else {
        loopSkew += jitter - loopHist[loopIdx];
        loopHist[loopIdx] = jitter;
        loopTargTs += loopInterval;
    }

    const timeout = Math.max(0, loopTargTs - ts - loopSkew / LOOP_N);

    if (loopRun) {
        timerId = setTimeout(lowDriftTimer, timeout);
    }

    self.postMessage({ loop: 'main', periods });

    if (++loopIdx === LOOP_N) {
        loopIdx = 0;
    }
}
