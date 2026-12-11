// Pure JS M1.1 Planetary Random Event definitions — zero DOM/canvas/Preact or systems imports.
// Runtime helpers (`{ hasTrait, getTraitVars, jobScale, modPlanetaryRes }`) are injected via `ctx`.

const RUINS_RESOURCES = ['Iron', 'Copper', 'Steel', 'Cement'];
const BRAWL_TOPICS = ['rations', 'territory', 'a dice game', 'firewood', 'water'];
const CHICKEN_PREDATORS = ['giant chicken', 'feral rooster', 'terror hen'];
const CHICKEN_CLUES = ['A stray feather', 'A cracked eggshell', 'A smear of garlic'];

/**
 * Returns an inclusive integer in [min, max] using `rng`.
 */
export function randInt(rng, min, max) {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    if (hi <= lo) return lo;
    return lo + Math.floor(rng() * (hi - lo + 1));
}

function pickFrom(list, rng) {
    return list[Math.floor(rng() * list.length) % list.length];
}

function getCitizenCount(state) {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return 0;
    return state?.resource?.[species]?.amount ?? 0;
}

/**
 * Removes up to `count` citizens and deducts matching worker slots starting from `d_job`.
 */
function killCitizens(state, count, ctx) {
    const species = state?.race?.species;
    const popRes = species ? state?.resource?.[species] : null;
    if (!popRes || popRes.amount <= 0 || count <= 0) return 0;

    const dead = Math.min(popRes.amount, count);
    popRes.amount -= dead;

    const civic = state.civic;
    if (civic) {
        let toRemove = dead;
        const isCarnivore = ctx?.hasTrait
            ? ctx.hasTrait(state, 'carnivore')
            : Boolean(state?.race?.carnivore);
        const defaultJob = civic.d_job || (isCarnivore ? 'hunter' : 'unemployed');
        const jobOrder = [
            defaultJob,
            ...Object.keys(civic).filter((k) => k !== defaultJob && k !== 'craftsman'),
        ];
        for (const jobId of jobOrder) {
            if (toRemove <= 0) break;
            const job = civic[jobId];
            if (job && typeof job.workers === 'number' && job.workers > 0) {
                const take = Math.min(toRemove, job.workers);
                job.workers -= take;
                toRemove -= take;
            }
        }
    }

    return dead;
}

export const PLANETARY_EVENTS = [
    {
        id: 'inspiration',
        type: 'major',
        visualType: 'inspiration',
        titleKey: 'event_inspiration',
        logKey: 'event_inspiration',
        condition(state) {
            return Boolean(state?.resource?.Knowledge?.display);
        },
        apply(state, rng = Math.random) {
            state.race.inspired = randInt(rng, 300, 600);
            return { logKey: 'event_inspiration', vars: [], logType: 'info' };
        },
    },
    {
        id: 'motivation',
        type: 'major',
        visualType: 'festival',
        titleKey: 'event_motivation',
        logKey: 'event_motivation',
        condition(state) {
            return (state?.tech?.primitive ?? 0) >= 1;
        },
        apply(state, rng = Math.random) {
            state.race.motivated = randInt(rng, 300, 600);
            return { logKey: 'event_motivation', vars: [], logType: 'info' };
        },
    },
    {
        id: 'fire',
        type: 'major',
        visualType: 'fire',
        titleKey: 'event_fire',
        logKey: 'event_fire',
        condition(state, ctx) {
            if (ctx?.hasTrait(state, 'kindling_kindred') || ctx?.hasTrait(state, 'evil')) return false;
            if (state?.race?.genus === 'aquatic') return false;
            return Boolean(state?.resource?.Lumber?.display);
        },
        apply(state, rng = Math.random, ctx) {
            const current = state?.resource?.Lumber?.amount ?? 0;
            const maxLoss = Math.max(1, Math.round(current / 4));
            const loss = current > 0 ? Math.min(current, randInt(rng, 1, maxLoss)) : 0;
            if (loss > 0) {
                ctx.modPlanetaryRes(state, 'Lumber', -loss);
            }
            return { logKey: 'event_fire', vars: [loss], logType: 'warning' };
        },
    },
    {
        id: 'ruins',
        type: 'major',
        visualType: 'ruins',
        titleKey: 'event_ruins',
        logKey: 'event_ruins',
        condition(state, ctx) {
            return Boolean(ctx?.hasTrait(state, 'ancient_ruins')) && Boolean(state?.resource?.Knowledge?.display);
        },
        apply(state, rng = Math.random, ctx) {
            for (const resId of RUINS_RESOURCES) {
                const res = state?.resource?.[resId];
                if (res?.display && res.max > 0) {
                    const gain = randInt(rng, 1, Math.max(1, Math.round(res.max / 4)));
                    ctx.modPlanetaryRes(state, resId, gain);
                }
            }
            return { logKey: 'event_ruins', vars: [], logType: 'info' };
        },
    },
    {
        id: 'mine_collapse',
        type: 'major',
        visualType: 'collapse',
        titleKey: 'event_mine_collapse',
        logKey: 'event_mine_collapse',
        condition(state) {
            if ((state?.tech?.mining ?? 0) < 1) return false;
            if (state?.city?.mine !== undefined && (state.city.mine?.count ?? 0) <= 0) return false;
            return getCitizenCount(state) > 0 && (state?.civic?.miner?.workers ?? 0) > 0;
        },
        apply(state) {
            const species = state?.race?.species;
            const popRes = species ? state?.resource?.[species] : null;
            if (popRes && popRes.amount > 0) {
                popRes.amount -= 1;
            }
            if (state?.civic?.miner && state.civic.miner.workers > 0) {
                state.civic.miner.workers -= 1;
            }
            return { logKey: 'event_mine_collapse', vars: [], logType: 'warning' };
        },
    },
    {
        id: 'brawl',
        type: 'major',
        visualType: 'brawl',
        titleKey: 'event_brawl_c',
        logKey: 'event_brawl_c',
        condition(state, ctx) {
            return (
                (state?.tech?.primitive ?? 0) >= 1 &&
                Boolean(ctx?.hasTrait(state, 'aggressive')) &&
                getCitizenCount(state) > 0
            );
        },
        apply(state, rng = Math.random, ctx) {
            const topic = pickFrom(BRAWL_TOPICS, rng);
            const aggVars = ctx.getTraitVars(state, 'aggressive');
            const garrison = state?.civic?.garrison;
            if (garrison && garrison.workers > 0) {
                const maxSoldiers = Math.max(1, ctx.jobScale(state, (aggVars[0] ?? 2) + 1));
                const dead = Math.min(garrison.workers, randInt(rng, 1, maxSoldiers));
                garrison.workers -= dead;
                return { logKey: 'event_brawl_s', vars: [topic, dead], logType: 'warning' };
            }
            const citizens = getCitizenCount(state);
            const maxCivilians = Math.max(1, ctx.jobScale(state, (aggVars[1] ?? aggVars[0] ?? 2) + 1));
            const dead = citizens > 0 ? killCitizens(state, randInt(rng, 1, maxCivilians), ctx) : 0;
            return { logKey: 'event_brawl_c', vars: [topic, dead], logType: 'warning' };
        },
    },
    {
        id: 'chicken_feast',
        type: 'minor',
        visualType: 'festival',
        titleKey: 'event_chicken',
        logKey: 'event_chicken',
        condition(state, ctx) {
            return (
                (state?.tech?.primitive ?? 0) >= 1 &&
                Boolean(ctx?.hasTrait(state, 'chicken')) &&
                getCitizenCount(state) > 0
            );
        },
        apply(state, rng = Math.random, ctx) {
            const predator = pickFrom(CHICKEN_PREDATORS, rng);
            const clue = pickFrom(CHICKEN_CLUES, rng);
            const dead = killCitizens(state, 1, ctx);
            return { logKey: 'event_chicken', vars: [predator, dead, clue], logType: 'warning' };
        },
    },
    {
        id: 'meteor_shower',
        type: 'minor',
        visualType: 'meteor',
        titleKey: 'event_meteor_shower',
        logKey: 'event_meteor_shower',
        condition(state) {
            return (state?.tech?.primitive ?? 0) >= 1;
        },
        apply() {
            return { logKey: 'event_meteor_shower', vars: [], logType: 'info' };
        },
    },
];

export const PLANETARY_EVENT_ALIASES = {
    meteor: 'meteor_shower',
    chicken: 'chicken_feast',
};

export const PLANETARY_EVENT_MAP = Object.fromEntries(PLANETARY_EVENTS.map((ev) => [ev.id, ev]));
