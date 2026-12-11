// Pure JS Planetary Random Event resolution system — zero DOM/canvas/Preact imports.
import { appendLog, isPlanetary } from '../core/state.js';
import { PLANETARY_EVENTS, PLANETARY_EVENT_ALIASES, PLANETARY_EVENT_MAP } from '../data/events.js';
import { jobScale, modPlanetaryRes } from './planetaryEconomy.js';
import { getTraitVars, hasTrait } from './traits.js';

const EVENT_CTX = {
    hasTrait,
    getTraitVars,
    jobScale,
    modPlanetaryRes,
};

const DEFAULT_EVENT_TIMER_DAYS = 40;
const EVENT_CUE_TTL_DAYS = 6;
const MAX_EVENT_HISTORY = 20;

function ensureEventsState(state) {
    if (!state.events || typeof state.events !== 'object') {
        state.events = {
            timer: DEFAULT_EVENT_TIMER_DAYS,
            lastId: null,
            activeCue: null,
            history: [],
        };
    }
    if (!Array.isArray(state.events.history)) {
        state.events.history = [];
    }
    return state.events;
}

function applyEvent(state, eventDef, rng) {
    const eventsState = ensureEventsState(state);
    const result = eventDef.apply(state, rng, EVENT_CTX) || {};
    const logKey = result.logKey || eventDef.logKey;
    const vars = Array.isArray(result.vars) ? result.vars : [];
    const logType = result.logType || 'info';

    appendLog(state, logKey, vars, logType);

    const day = state.stats?.days ?? 0;
    const cue = {
        id: eventDef.id,
        visualType: eventDef.visualType,
        titleKey: eventDef.titleKey,
        logKey,
        vars,
        day,
        ttlDays: EVENT_CUE_TTL_DAYS,
    };

    eventsState.lastId = eventDef.id;
    eventsState.activeCue = cue;
    eventsState.history.unshift({ id: eventDef.id, day });
    if (eventsState.history.length > MAX_EVENT_HISTORY) {
        eventsState.history.length = MAX_EVENT_HISTORY;
    }

    return cue;
}

export function canTriggerPlanetaryEvent(state, eventId) {
    const resolvedId = PLANETARY_EVENT_ALIASES[eventId] || eventId;
    const eventDef = PLANETARY_EVENT_MAP[resolvedId];
    if (!eventDef) return false;
    return Boolean(eventDef.condition(state, EVENT_CTX));
}

/**
 * Triggers a specific canonical planetary event by ID (or alias).
 * Used by tests and Dev Mode `Trigger Event`.
 */
export function triggerPlanetaryEventById(state, eventId, rng = Math.random) {
    if (!isPlanetary(state)) {
        return { ok: false, eventId, cue: null, reason: 'not_planetary' };
    }
    const resolvedId = PLANETARY_EVENT_ALIASES[eventId] || eventId;
    const eventDef = PLANETARY_EVENT_MAP[resolvedId];
    if (!eventDef) {
        return { ok: false, eventId, cue: null, reason: 'unknown_event' };
    }

    const cue = applyEvent(state, eventDef, rng);
    return { ok: true, eventId: eventDef.id, cue };
}

/**
 * Advances planetary event cue TTL and random event timer on each `longLoop` day tick.
 */
export function tickPlanetaryEvents(state, rng = Math.random) {
    if (!isPlanetary(state)) {
        return null;
    }

    for (const buffKey of ['inspired', 'motivated']) {
        if ((state.race?.[buffKey] || 0) > 0) {
            state.race[buffKey] -= 1;
            if (state.race[buffKey] <= 0) {
                delete state.race[buffKey];
            }
        }
    }

    const eventsState = ensureEventsState(state);

    if (eventsState.activeCue) {
        eventsState.activeCue.ttlDays -= 1;
        if (eventsState.activeCue.ttlDays <= 0) {
            eventsState.activeCue = null;
        }
    }

    eventsState.timer -= 1;
    if (eventsState.timer > 0) {
        return null;
    }

    const eligible = PLANETARY_EVENTS.filter((ev) => ev.condition(state, EVENT_CTX));
    eventsState.timer = DEFAULT_EVENT_TIMER_DAYS + Math.floor(rng() * (DEFAULT_EVENT_TIMER_DAYS + 1));

    if (eligible.length === 0) {
        return null;
    }

    const pool =
        eligible.length > 1
            ? eligible.filter((ev) => ev.id !== eventsState.lastId)
            : eligible;
    const picked = pool[Math.floor(rng() * pool.length)] || eligible[0];

    return applyEvent(state, picked, rng);
}
