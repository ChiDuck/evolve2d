import { describe, it, expect, vi } from 'vitest';
import {
    ATIME_MAX_DAYS,
    ATIME_THRESHOLD_MS,
    BASE_FAST_MS,
    LONG_RATIO,
    MAX_CATCHUP_PERIODS,
    MID_RATIO,
    addATime,
    createClockEngine,
    getFastLoopPeriodMs,
} from '../src/core/clock.js';

function makeClockState(current = 1_000_000) {
    return {
        settings: { pause: false, at: 0, atEnabled: true },
        stats: { current },
    };
}

describe('Clock Engine & Accelerated Time (Issue 02)', () => {
    it('fires fast, mid, and long loops at exact 1:4:20 canonical ratios', () => {
        const state = makeClockState();
        let fast = 0;
        let mid = 0;
        let long = 0;

        const clock = createClockEngine({
            getState: () => state,
            onFastLoop: () => fast++,
            onMidLoop: () => mid++,
            onLongLoop: () => long++,
            now: () => state.stats.current + 1000,
        });

        clock.start();
        clock.stepPeriods(LONG_RATIO);

        expect(fast).toBe(20);
        expect(mid).toBe(20 / MID_RATIO);
        expect(long).toBe(1);
        expect(clock.getLoopTick()).toBe(0);
    });

    it('caps catch-up periods at MAX_CATCHUP_PERIODS (12 game days)', () => {
        const state = makeClockState();
        let fast = 0;
        const clock = createClockEngine({
            getState: () => state,
            onFastLoop: () => fast++,
            now: () => state.stats.current + 1000,
        });

        clock.start();
        const executed = clock.stepPeriods(9999);

        expect(executed).toBe(MAX_CATCHUP_PERIODS);
        expect(fast).toBe(MAX_CATCHUP_PERIODS);
    });

    it('banks Accelerated Time after >= 120s offline/paused and caps at 11520 days', () => {
        const state = makeClockState(0);
        // Below 120s threshold -> 0 banked
        addATime(state, ATIME_THRESHOLD_MS - 1);
        expect(state.settings.at).toBe(0);

        // Exactly 150s -> floor((2/3) * 150000 * 2 / 5000) = 40 days
        addATime(state, 150_000);
        expect(state.settings.at).toBe(40);
        expect(getFastLoopPeriodMs(state)).toBe(BASE_FAST_MS / 2);

        // Huge offline gap -> capped at 11520
        addATime(state, 150_000 + 100 * 3600 * 1000);
        expect(state.settings.at).toBe(ATIME_MAX_DAYS);
    });

    it('halts ticks on Pause, banks time on resume, and drops back to 250ms when AT depletes', () => {
        let fakeNow = 1_000_000;
        const state = makeClockState(fakeNow);
        const messages = [];
        const mockWorker = {
            postMessage: vi.fn((msg) => messages.push(msg)),
            addEventListener: vi.fn(),
            terminate: vi.fn(),
        };

        const clock = createClockEngine({
            getState: () => state,
            workerFactory: () => mockWorker,
            now: () => fakeNow,
        });

        clock.start();
        expect(messages.at(-1)).toEqual({ loop: 'start', period: 250 });

        // Pause for 150s -> 40 AT days banked on resume
        clock.setPaused(true);
        expect(clock.stepPeriods(10)).toBe(0);
        fakeNow += 150_000;

        clock.setPaused(false);
        expect(state.settings.at).toBe(40);
        expect(messages.at(-1)).toEqual({ loop: 'start', period: 125 });

        // Run 40 long loops -> AT reaches 0 -> restarts worker at 250ms
        state.settings.at = 1;
        clock.stepPeriods(LONG_RATIO);
        expect(state.settings.at).toBe(0);
        expect(messages.at(-1)).toEqual({ loop: 'start', period: 250 });
    });
});
