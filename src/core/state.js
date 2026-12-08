// Game state: the single persistent, serializable source of truth.
// `state` is a stable object reference; use replaceState() to swap its
// contents (load, prestige, hard reset) so every importer sees the change.

export function createFreshState(keepPrestige = null) {
    return {
        phase: 1, // 1 = Primordial Ooze, 2 = Civilization
        species: null,
        year: 0,
        day: 1,
        dayProgress: 0,
        seasonIdx: 0,
        weatherIdx: 0,
        speed: 1,
        plasmids: keepPrestige ? keepPrestige.plasmids : 0,
        resets: keepPrestige ? keepPrestige.resets : 0,

        res: {
            rna: 0, dna: 0,
            food: 25, lumber: 20, stone: 10, money: 0, knowledge: 0,
            copper: 0, iron: 0, cement: 0, steel: 0, uranium: 0,
            plywood: 0, brick: 0, wrought: 0
        },
        rates: {},
        caps: {},

        evo: {
            membrane: 0, organelles: 0, nucleus: 0, eukaryotic: 0,
            mitochondria: 0, sexual_repro: 0, multicellular: 0, sentience: 0
        },

        buildings: {},
        placedBuildings: [], // { id, type, gx, gy } on 2D civ tile grid
        tech: {},
        jobs: { farmer: 1, lumberjack: 1, quarry: 0, miner: 0, professor: 0, craftsman: 0, soldier: 0 },
        population: 2,
        popGrowth: 0,
        taxRate: 15, // 0..40%
        morale: 100,
        powerNet: 0,
        powerGen: 0,
        powerUse: 0,
        raidCooldown: 75,
        logs: [
            { time: 'N0·Ng1', text: 'Bạn là một giọt nguyên sinh chất (Protoplasm) trôi nổi trong đại dương nguyên thủy.', type: 'info' }
        ]
    };
}

export const state = createFreshState();

/** Replace the contents of `state` in place with `next`. */
export function replaceState(next) {
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, next);
}
