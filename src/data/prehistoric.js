// Canonical Prehistoric (evolution) action tree mirrored 1:1 from
// pmotschmann/Evolve@3436358dcd03d9f9e071d51ea071e0a78c0322e4 (src/actions.js lines 22-928).

export function evolveCosts(state, molecule, base, mult, offset = 0) {
    const count = (state.evolution[molecule]?.count || 0) + offset;
    return count * mult + base;
}

export const PREHISTORIC_ACTIONS = [
    // Repeatable cellular upgrades
    {
        id: 'membrane',
        repeatable: true,
        titleKey: 'evo_membrane_title',
        descKey: 'evo_membrane_desc',
        effectKey: 'evo_membrane_effect',
        effectVars: (s) => [(s.evolution.mitochondria?.count || 0) * 5 + 5],
        condition: (s) => Boolean(s.evolution.membrane),
        cost: (s, offset = 0) => ({ RNA: evolveCosts(s, 'membrane', 2, 2, offset) }),
        apply: (s) => {
            s.evolution.membrane.count += 1;
        },
    },
    {
        id: 'organelles',
        repeatable: true,
        titleKey: 'evo_organelles_title',
        descKey: 'evo_organelles_desc',
        effectKey: 'evo_organelles_effect',
        effectVars: (s) => [1 + ((s.tech.evo || 0) >= 2 ? 1 : 0)],
        condition: (s) => Boolean(s.evolution.organelles),
        cost: (s, offset = 0) => ({
            RNA: evolveCosts(s, 'organelles', 12, 8, offset),
            DNA: evolveCosts(s, 'organelles', 4, 4, offset),
        }),
        apply: (s) => {
            s.evolution.organelles.count += 1;
        },
    },
    {
        id: 'nucleus',
        repeatable: true,
        titleKey: 'evo_nucleus_title',
        descKey: 'evo_nucleus_desc',
        effectKey: 'evo_nucleus_effect',
        effectVars: (s) => [(s.tech.evo || 0) >= 5 ? 2 : 1],
        condition: (s) => Boolean(s.evolution.nucleus),
        cost: (s, offset = 0) => ({
            RNA: evolveCosts(s, 'nucleus', 38, (s.tech.evo || 0) >= 4 ? 16 : 32, offset),
            DNA: evolveCosts(s, 'nucleus', 18, (s.tech.evo || 0) >= 4 ? 12 : 16, offset),
        }),
        apply: (s) => {
            s.evolution.nucleus.count += 1;
        },
    },
    {
        id: 'eukaryotic_cell',
        repeatable: true,
        titleKey: 'evo_eukaryotic_title',
        descKey: 'evo_eukaryotic_desc',
        effectKey: 'evo_eukaryotic_effect',
        effectVars: (s) => [(s.evolution.mitochondria?.count || 0) * 10 + 10],
        condition: (s) => Boolean(s.evolution.eukaryotic_cell),
        cost: (s, offset = 0) => ({
            RNA: evolveCosts(s, 'eukaryotic_cell', 20, 20, offset),
            DNA: evolveCosts(s, 'eukaryotic_cell', 40, 12, offset),
        }),
        apply: (s) => {
            s.evolution.eukaryotic_cell.count += 1;
        },
    },
    {
        id: 'mitochondria',
        repeatable: true,
        titleKey: 'evo_mitochondria_title',
        descKey: 'evo_mitochondria_desc',
        effectKey: 'evo_mitochondria_effect',
        effectVars: () => [],
        condition: (s) => Boolean(s.evolution.mitochondria),
        cost: (s, offset = 0) => ({
            RNA: evolveCosts(s, 'mitochondria', 75, 50, offset),
            DNA: evolveCosts(s, 'mitochondria', 65, 35, offset),
        }),
        apply: (s) => {
            s.evolution.mitochondria.count += 1;
        },
    },

    // Evolutionary milestones & Genus branches (Grassland / Standard first run)
    {
        id: 'sexual_reproduction',
        repeatable: false,
        titleKey: 'evo_sexual_reproduction_title',
        descKey: 'evo_sexual_reproduction_desc',
        effectKey: 'evo_sexual_reproduction_effect',
        effectVars: () => [],
        reqs: { evo: 1 },
        grant: ['evo', 2],
        condition: (s) => s.tech.evo === 1,
        cost: () => ({ DNA: 150 }),
        apply: (s) => {
            s.tech.evo = 2;
        },
    },
    {
        id: 'phagocytosis',
        repeatable: false,
        titleKey: 'evo_phagocytosis_title',
        descKey: 'evo_phagocytosis_desc',
        effectKey: 'evo_phagocytosis_effect',
        effectVars: () => [],
        reqs: { evo: 2 },
        grant: ['evo', 3],
        condition: (s) => s.tech.evo === 2,
        cost: () => ({ DNA: 175 }),
        apply: (s) => {
            s.tech.evo = 3;
            s.tech.evo_animal = 1;
        },
    },
    {
        id: 'chloroplasts',
        repeatable: false,
        titleKey: 'evo_chloroplasts_title',
        descKey: 'evo_chloroplasts_desc',
        effectKey: 'evo_chloroplasts_effect',
        effectVars: () => [],
        reqs: { evo: 2 },
        grant: ['evo', 3],
        condition: (s) => s.tech.evo === 2,
        cost: () => ({ DNA: 175 }),
        apply: (s) => {
            s.tech.evo = 3;
            s.tech.evo_plant = 1;
        },
    },
    {
        id: 'chitin',
        repeatable: false,
        titleKey: 'evo_chitin_title',
        descKey: 'evo_chitin_desc',
        effectKey: 'evo_chitin_effect',
        effectVars: () => [],
        reqs: { evo: 2 },
        grant: ['evo', 3],
        condition: (s) => s.tech.evo === 2,
        cost: () => ({ DNA: 175 }),
        apply: (s) => {
            s.tech.evo = 3;
            s.tech.evo_fungi = 1;
        },
    },
    {
        id: 'multicellular',
        repeatable: false,
        titleKey: 'evo_multicellular_title',
        descKey: 'evo_multicellular_desc',
        effectKey: 'evo_multicellular_effect',
        effectVars: () => [],
        reqs: { evo: 3 },
        grant: ['evo', 4],
        condition: (s) => s.tech.evo === 3,
        cost: () => ({ DNA: 200 }),
        apply: (s) => {
            s.tech.evo = 4;
        },
    },
    {
        id: 'spores',
        repeatable: false,
        titleKey: 'evo_spores_title',
        descKey: 'evo_spores_desc',
        effectKey: 'evo_nucleus_boost',
        effectVars: () => [],
        reqs: { evo: 4, evo_fungi: 1 },
        grant: ['evo', 5],
        condition: (s) => s.tech.evo === 4 && s.tech.evo_fungi === 1,
        cost: () => ({ DNA: 230 }),
        apply: (s) => {
            s.tech.evo = 5;
        },
    },
    {
        id: 'poikilohydric',
        repeatable: false,
        titleKey: 'evo_poikilohydric_title',
        descKey: 'evo_poikilohydric_desc',
        effectKey: 'evo_nucleus_boost',
        effectVars: () => [],
        reqs: { evo: 4, evo_plant: 1 },
        grant: ['evo', 5],
        condition: (s) => s.tech.evo === 4 && s.tech.evo_plant === 1,
        cost: () => ({ DNA: 230 }),
        apply: (s) => {
            s.tech.evo = 5;
        },
    },
    {
        id: 'bilateral_symmetry',
        repeatable: false,
        titleKey: 'evo_bilateral_symmetry_title',
        descKey: 'evo_bilateral_symmetry_desc',
        effectKey: 'evo_nucleus_boost',
        effectVars: () => [],
        reqs: { evo: 4, evo_animal: 1 },
        grant: ['evo', 5],
        condition: (s) => s.tech.evo === 4 && s.tech.evo_animal === 1,
        cost: () => ({ DNA: 230 }),
        apply: (s) => {
            s.tech.evo = 5;
            s.evolution.final = 80;
            s.tech.evo_insectoid = 1;
            s.tech.evo_mammals = 1;
            s.tech.evo_eggshell = 1;
        },
    },
    {
        id: 'bryophyte',
        repeatable: false,
        titleKey: 'evo_bryophyte_title',
        descKey: 'evo_bryophyte_desc',
        effectKey: 'evo_bryophyte_effect',
        effectVars: () => [],
        reqs: { evo: 5 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 5 && Boolean(s.tech.evo_plant || s.tech.evo_fungi),
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.evolution.final = 100;
            if (s.tech.evo_fungi) s.tech.evo_fungi = 2;
            if (s.tech.evo_plant) s.tech.evo_plant = 2;
        },
    },
    {
        id: 'athropods',
        repeatable: false,
        titleKey: 'evo_athropods_title',
        descKey: 'evo_athropods_desc',
        effectKey: 'evo_athropods_effect',
        effectVars: () => [],
        reqs: { evo: 5, evo_insectoid: 1 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 5 && s.tech.evo_insectoid === 1,
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_insectoid = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'mammals',
        repeatable: false,
        titleKey: 'evo_mammals_title',
        descKey: 'evo_mammals_desc',
        effectKey: 'evo_mammals_effect',
        effectVars: () => [],
        reqs: { evo: 5, evo_mammals: 1 },
        grant: ['evo', 6],
        condition: (s) => s.tech.evo === 5 && s.tech.evo_mammals === 1,
        cost: () => ({ DNA: 245 }),
        apply: (s) => {
            s.tech.evo = 6;
            s.tech.evo_humanoid = 1;
            s.tech.evo_giant = 1;
            s.tech.evo_small = 1;
            s.tech.evo_animalism = 1;
            s.evolution.final = 90;
        },
    },
    {
        id: 'humanoid',
        repeatable: false,
        titleKey: 'evo_humanoid_title',
        descKey: 'evo_humanoid_desc',
        effectKey: 'evo_humanoid_effect',
        effectVars: () => [],
        reqs: { evo: 6, evo_humanoid: 1 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 6 && s.tech.evo_humanoid === 1,
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_humanoid = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'gigantism',
        repeatable: false,
        titleKey: 'evo_gigantism_title',
        descKey: 'evo_gigantism_desc',
        effectKey: 'evo_gigantism_effect',
        effectVars: () => [],
        reqs: { evo: 6, evo_giant: 1 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 6 && s.tech.evo_giant === 1,
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_giant = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'dwarfism',
        repeatable: false,
        titleKey: 'evo_dwarfism_title',
        descKey: 'evo_dwarfism_desc',
        effectKey: 'evo_dwarfism_effect',
        effectVars: () => [],
        reqs: { evo: 6, evo_small: 1 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 6 && s.tech.evo_small === 1,
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_small = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'animalism',
        repeatable: false,
        titleKey: 'evo_animalism_title',
        descKey: 'evo_animalism_desc',
        effectKey: 'evo_animalism_effect',
        effectVars: () => [],
        reqs: { evo: 6, evo_animalism: 1 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 6 && s.tech.evo_animalism === 1,
        cost: () => ({ DNA: 250 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_animalism = 2;
            s.evolution.final = 95;
        },
    },
    {
        id: 'carnivore',
        repeatable: false,
        titleKey: 'evo_carnivore_title',
        descKey: 'evo_carnivore_desc',
        effectKey: 'evo_carnivore_effect',
        effectVars: () => [],
        reqs: { evo_animalism: 2 },
        grant: ['evo_animalism', 3],
        condition: (s) => s.tech.evo === 7 && s.tech.evo_animalism === 2,
        cost: () => ({ DNA: 255 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_animalism = 3;
            s.tech.evo_carnivore = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'herbivore',
        repeatable: false,
        titleKey: 'evo_herbivore_title',
        descKey: 'evo_herbivore_desc',
        effectKey: 'evo_herbivore_effect',
        effectVars: () => [],
        reqs: { evo_animalism: 2 },
        grant: ['evo_animalism', 3],
        condition: (s) => s.tech.evo === 7 && s.tech.evo_animalism === 2,
        cost: () => ({ DNA: 255 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_animalism = 3;
            s.tech.evo_herbivore = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'eggshell',
        repeatable: false,
        titleKey: 'evo_eggshell_title',
        descKey: 'evo_eggshell_desc',
        effectKey: 'evo_eggshell_effect',
        effectVars: () => [],
        reqs: { evo: 5, evo_eggshell: 1 },
        grant: ['evo', 6],
        condition: (s) => s.tech.evo === 5 && s.tech.evo_eggshell === 1,
        cost: () => ({ DNA: 245 }),
        apply: (s) => {
            s.tech.evo = 6;
            s.tech.evo_eggshell = 2;
            s.evolution.final = 90;
        },
    },
    {
        id: 'endothermic',
        repeatable: false,
        titleKey: 'evo_endothermic_title',
        descKey: 'evo_endothermic_desc',
        effectKey: 'evo_endothermic_effect',
        effectVars: () => [],
        reqs: { evo: 6, evo_eggshell: 2 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 6 && s.tech.evo_eggshell === 2,
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_avian = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'ectothermic',
        repeatable: false,
        titleKey: 'evo_ectothermic_title',
        descKey: 'evo_ectothermic_desc',
        effectKey: 'evo_ectothermic_effect',
        effectVars: () => [],
        reqs: { evo: 6, evo_eggshell: 2 },
        grant: ['evo', 7],
        condition: (s) => s.tech.evo === 6 && s.tech.evo_eggshell === 2,
        cost: () => ({ DNA: 260 }),
        apply: (s) => {
            s.tech.evo = 7;
            s.tech.evo_reptilian = 2;
            s.evolution.final = 100;
        },
    },
    {
        id: 'sentience',
        repeatable: false,
        titleKey: 'evo_sentience_title',
        descKey: 'evo_sentience_desc',
        effectKey: 'evo_sentience_effect',
        effectVars: () => [],
        reqs: { evo: 7 },
        grant: ['evo', 8],
        condition: (s) => s.tech.evo === 7 && s.evolution.final === 100,
        cost: () => ({ RNA: 300, DNA: 300 }),
        isSentience: true,
    },
];

export const PREHISTORIC_ACTION_MAP = Object.fromEntries(
    PREHISTORIC_ACTIONS.map((a) => [a.id, a])
);
