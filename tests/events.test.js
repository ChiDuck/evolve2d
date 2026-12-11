import { describe, it, expect } from 'vitest';
import { createFreshState, initPlanetaryState } from '../src/core/state.js';
import { PLANETARY_EVENTS, PLANETARY_EVENT_MAP } from '../src/data/events.js';
import {
    canTriggerPlanetaryEvent,
    tickPlanetaryEvents,
    triggerPlanetaryEventById,
} from '../src/systems/events.js';

function makePlanetaryState(species = 'human', overrides = {}) {
    const state = createFreshState(1_700_000_000_000);
    state.race.species = species;
    state.race.genus = overrides.genus ?? 'humanoid';
    initPlanetaryState(state);
    state.tech = { primitive: 1, ...(overrides.tech || {}) };
    state.stats.days = overrides.days ?? 12;
    if (overrides.citizens !== undefined) {
        state.resource[species].amount = overrides.citizens;
        state.resource[species].max = Math.max(10, overrides.citizens);
    }
    if (overrides.race) {
        Object.assign(state.race, overrides.race);
    }
    return state;
}

function makeSeqRng(values) {
    let idx = 0;
    return () => {
        const val = values[idx % values.length];
        idx += 1;
        return val;
    };
}

describe('Planetary Random Events (Issue 05)', () => {
    it('exports canonical M1.1 event definitions without DOM dependencies', () => {
        const ids = PLANETARY_EVENTS.map((e) => e.id);
        expect(ids).toEqual(
            expect.arrayContaining([
                'inspiration',
                'motivation',
                'fire',
                'ruins',
                'mine_collapse',
                'brawl',
                'chicken_feast',
                'meteor_shower',
            ])
        );
        expect(PLANETARY_EVENT_MAP.meteor_shower.visualType).toBe('meteor');
    });

    it('triggers inspiration, motivation, and meteor_shower deterministically via triggerPlanetaryEventById', () => {
        const state = makePlanetaryState('human', { days: 25 });
        state.resource.Knowledge.display = true;

        const insp = triggerPlanetaryEventById(state, 'inspiration', makeSeqRng([0.5]));
        expect(insp.ok).toBe(true);
        expect(insp.eventId).toBe('inspiration');
        expect(state.race.inspired).toBe(450);
        expect(insp.cue).toEqual({
            id: 'inspiration',
            visualType: 'inspiration',
            titleKey: 'event_inspiration',
            logKey: 'event_inspiration',
            vars: [],
            day: 25,
            ttlDays: 6,
        });
        expect(state.log[0].key).toBe('event_inspiration');

        const mot = triggerPlanetaryEventById(state, 'motivation', makeSeqRng([0]));
        expect(mot.ok).toBe(true);
        expect(state.race.motivated).toBe(300);
        expect(state.events.activeCue.visualType).toBe('festival');

        const met = triggerPlanetaryEventById(state, 'meteor', makeSeqRng([0]));
        expect(met.ok).toBe(true);
        expect(met.eventId).toBe('meteor_shower');
        expect(met.cue.visualType).toBe('meteor');
        expect(state.log[0].key).toBe('event_meteor_shower');

        const unknown = triggerPlanetaryEventById(state, 'nonexistent_event');
        expect(unknown.ok).toBe(false);
    });

    it('gates fire for kindling_kindred/evil/aquatic and deducts canonical lumber', () => {
        const entish = makePlanetaryState('entish', { genus: 'plant' });
        expect(canTriggerPlanetaryEvent(entish, 'fire')).toBe(false);

        const aquatic = makePlanetaryState('sharkin', { genus: 'aquatic' });
        expect(canTriggerPlanetaryEvent(aquatic, 'fire')).toBe(false);

        const evil = makePlanetaryState('human', { race: { evil: true } });
        expect(canTriggerPlanetaryEvent(evil, 'fire')).toBe(false);

        const human = makePlanetaryState('human');
        human.resource.Lumber.display = true;
        human.resource.Lumber.amount = 100;
        expect(canTriggerPlanetaryEvent(human, 'fire')).toBe(true);

        // max loss = round(100 / 4) = 25; rng=0.999 -> loss=25
        const res = triggerPlanetaryEventById(human, 'fire', makeSeqRng([0.999]));
        expect(res.ok).toBe(true);
        expect(human.resource.Lumber.amount).toBe(75);
        expect(res.cue.visualType).toBe('fire');
        expect(res.cue.vars).toEqual([25]);
        expect(human.log[0].key).toBe('event_fire');
        expect(human.log[0].vars).toEqual([25]);
    });

    it('gates ruins by ancient_ruins + Knowledge and rewards displayed metals/cement', () => {
        const plain = makePlanetaryState('human');
        plain.resource.Knowledge.display = true;
        expect(canTriggerPlanetaryEvent(plain, 'ruins')).toBe(false);

        const ancient = makePlanetaryState('human', { race: { ancient_ruins: true } });
        ancient.resource.Knowledge.display = true;
        ancient.resource.Copper.display = true;
        ancient.resource.Copper.amount = 10;
        ancient.resource.Copper.max = 100;
        ancient.resource.Iron.display = false;
        ancient.resource.Iron.amount = 0;
        expect(canTriggerPlanetaryEvent(ancient, 'ruins')).toBe(true);

        // rng=0 -> gain = 1
        const res = triggerPlanetaryEventById(ancient, 'ruins', makeSeqRng([0]));
        expect(res.ok).toBe(true);
        expect(ancient.resource.Copper.amount).toBe(11);
        expect(ancient.resource.Iron.amount).toBe(0);
        expect(res.cue.visualType).toBe('ruins');
        expect(ancient.log[0].key).toBe('event_ruins');
    });

    it('gates mine_collapse on mining, mine, and active miners, killing 1 miner', () => {
        const state = makePlanetaryState('human', { tech: { mining: 2 }, citizens: 5 });
        state.civic.unemployed.workers = 5;
        state.city.mine = { count: 0 };
        expect(canTriggerPlanetaryEvent(state, 'mine_collapse')).toBe(false);

        state.city.mine = { count: 1 };
        state.civic.miner.max = 2;
        state.civic.miner.workers = 2;
        state.civic.unemployed.workers = 3;
        expect(canTriggerPlanetaryEvent(state, 'mine_collapse')).toBe(true);

        const res = triggerPlanetaryEventById(state, 'mine_collapse');
        expect(res.ok).toBe(true);
        expect(state.resource.human.amount).toBe(4);
        expect(state.civic.miner.workers).toBe(1);
        expect(res.cue.visualType).toBe('collapse');
        expect(state.log[0].key).toBe('event_mine_collapse');
    });

    it('gates brawl and chicken_feast by traits and resolves civilian casualties cleanly', () => {
        const state = makePlanetaryState('human', {
            citizens: 6,
            race: { aggressive: true, chicken: true },
        });
        state.civic.unemployed.workers = 6;
        expect(canTriggerPlanetaryEvent(state, 'brawl')).toBe(true);
        expect(canTriggerPlanetaryEvent(state, 'chicken_feast')).toBe(true);

        const brawlRes = triggerPlanetaryEventById(state, 'brawl', makeSeqRng([0]));
        expect(brawlRes.ok).toBe(true);
        expect(state.resource.human.amount).toBe(5);
        expect(state.civic.unemployed.workers).toBe(5);
        expect(brawlRes.cue.visualType).toBe('brawl');
        expect(brawlRes.cue.logKey).toBe('event_brawl_c');
        expect(brawlRes.cue.vars[1]).toBe(1);

        const chickenRes = triggerPlanetaryEventById(state, 'chicken_feast', makeSeqRng([0]));
        expect(chickenRes.ok).toBe(true);
        expect(state.resource.human.amount).toBe(4);
        expect(state.civic.unemployed.workers).toBe(4);
        expect(chickenRes.cue.visualType).toBe('festival');
        expect(chickenRes.cue.logKey).toBe('event_chicken');
        expect(chickenRes.cue.vars).toHaveLength(3);
        expect(chickenRes.cue.vars[1]).toBe(1);
    });

    it('ticks timer countdown, avoids immediate repeat lastId, and expires activeCue after 6 days', () => {
        const protoplasm = createFreshState(1_700_000_000_000);
        expect(tickPlanetaryEvents(protoplasm, makeSeqRng([0]))).toBeNull();

        const state = makePlanetaryState('human', { days: 40 });
        state.resource.Knowledge.display = true;
        state.resource.Lumber.display = false;
        // Eligible events: inspiration, motivation, meteor_shower
        state.events.timer = 2;
        state.events.lastId = 'inspiration';

        // Day 1: timer 2 -> 1, no event
        expect(tickPlanetaryEvents(state, makeSeqRng([0]))).toBeNull();
        expect(state.events.timer).toBe(1);
        expect(state.events.activeCue).toBeNull();

        // Day 2: timer 1 -> 0, triggers first non-lastId eligible event ('motivation')
        const cue = tickPlanetaryEvents(state, makeSeqRng([0]));
        expect(cue).not.toBeNull();
        expect(cue.id).toBe('motivation');
        expect(cue.ttlDays).toBe(6);
        expect(state.events.lastId).toBe('motivation');
        expect(state.events.timer).toBeGreaterThanOrEqual(40);
        expect(state.log[0].key).toBe('event_motivation');

        // Days 3..7: ttlDays decrements 6 -> 5 -> 4 -> 3 -> 2 -> 1 (still active)
        for (let expectedTtl = 5; expectedTtl >= 1; expectedTtl -= 1) {
            tickPlanetaryEvents(state, makeSeqRng([0]));
            expect(state.events.activeCue?.ttlDays).toBe(expectedTtl);
        }

        // Day 8: ttlDays 1 -> 0, activeCue expires to null
        tickPlanetaryEvents(state, makeSeqRng([0]));
        expect(state.events.activeCue).toBeNull();
    });

    it('decays inspired and motivated counters by 1 per longLoop day until deleted', () => {
        const state = makePlanetaryState('human', { days: 10 });
        state.events.timer = 50;
        state.race.inspired = 2;
        state.race.motivated = 1;

        tickPlanetaryEvents(state, makeSeqRng([0]));
        expect(state.race.inspired).toBe(1);
        expect(state.race.motivated).toBeUndefined();

        tickPlanetaryEvents(state, makeSeqRng([0]));
        expect(state.race.inspired).toBeUndefined();
    });
});
