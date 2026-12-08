// Canonical first-run Grassland / Standard Genera, Species, and innate Traits
// mirrored 1:1 from pmotschmann/Evolve@3436358dcd03d9f9e071d51ea071e0a78c0322e4 (src/races.js).

export const GENUS_DEF = {
    humanoid: {
        id: 'humanoid',
        nameKey: 'genelab_genus_humanoid',
        traits: ['adaptable', 'wasteful'],
        oppose: ['fungi'],
    },
    carnivore: {
        id: 'carnivore',
        nameKey: 'genelab_genus_carnivore',
        traits: ['carnivore', 'beast', 'cautious'],
        oppose: ['herbivore'],
    },
    herbivore: {
        id: 'herbivore',
        nameKey: 'genelab_genus_herbivore',
        traits: ['herbivore', 'instinct'],
        oppose: ['carnivore'],
    },
    small: {
        id: 'small',
        nameKey: 'genelab_genus_small',
        traits: ['small', 'weak'],
        oppose: ['giant'],
    },
    giant: {
        id: 'giant',
        nameKey: 'genelab_genus_giant',
        traits: ['large', 'strong'],
        oppose: ['small'],
    },
    reptilian: {
        id: 'reptilian',
        nameKey: 'genelab_genus_reptilian',
        traits: ['cold_blooded', 'scales'],
        oppose: ['avian'],
    },
    avian: {
        id: 'avian',
        nameKey: 'genelab_genus_avian',
        traits: ['flier', 'hollow_bones', 'sky_lover'],
        oppose: ['reptilian'],
    },
    insectoid: {
        id: 'insectoid',
        nameKey: 'genelab_genus_insectoid',
        traits: ['high_pop', 'fast_growth', 'high_metabolism'],
        oppose: ['plant'],
    },
    plant: {
        id: 'plant',
        nameKey: 'genelab_genus_plant',
        traits: ['sappy', 'asymmetrical'],
        oppose: ['insectoid'],
    },
    fungi: {
        id: 'fungi',
        nameKey: 'genelab_genus_fungi',
        traits: ['detritivore', 'spongy'],
        oppose: ['humanoid'],
    },
};

export const SPECIES_DEF = {
    // Humanoid
    human: { id: 'human', nameKey: 'race_human', type: 'humanoid', traits: ['creative', 'diverse'] },
    elven: { id: 'elven', nameKey: 'race_elven', type: 'humanoid', traits: ['studious', 'arrogant'] },
    orc: { id: 'orc', nameKey: 'race_orc', type: 'humanoid', traits: ['brute', 'angry'] },
    // Carnivore
    cath: { id: 'cath', nameKey: 'race_cath', type: 'carnivore', traits: ['lazy', 'curious'] },
    wolven: { id: 'wolven', nameKey: 'race_wolven', type: 'carnivore', traits: ['pack_mentality', 'tracker'] },
    vulpine: { id: 'vulpine', nameKey: 'race_vulpine', type: 'carnivore', traits: ['playful', 'freespirit'] },
    // Herbivore
    centaur: { id: 'centaur', nameKey: 'race_centaur', type: 'herbivore', traits: ['sniper', 'hooved'] },
    rhinotaur: { id: 'rhinotaur', nameKey: 'race_rhinotaur', type: 'herbivore', traits: ['rage', 'heavy'] },
    capybara: { id: 'capybara', nameKey: 'race_capybara', type: 'herbivore', traits: ['gnawer', 'calm'] },
    // Small
    kobold: { id: 'kobold', nameKey: 'race_kobold', type: 'small', traits: ['pack_rat', 'paranoid'] },
    goblin: { id: 'goblin', nameKey: 'race_goblin', type: 'small', traits: ['greedy', 'merchant'] },
    gnome: { id: 'gnome', nameKey: 'race_gnome', type: 'small', traits: ['smart', 'puny'] },
    // Giant
    ogre: { id: 'ogre', nameKey: 'race_ogre', type: 'giant', traits: ['dumb', 'tough'] },
    cyclops: { id: 'cyclops', nameKey: 'race_cyclops', type: 'giant', traits: ['nearsighted', 'intelligent'] },
    troll: { id: 'troll', nameKey: 'race_troll', type: 'giant', traits: ['regenerative', 'gluttony'] },
    // Reptilian
    tortoisan: { id: 'tortoisan', nameKey: 'race_tortoisan', type: 'reptilian', traits: ['slow', 'armored'] },
    gecko: { id: 'gecko', nameKey: 'race_gecko', type: 'reptilian', traits: ['optimistic', 'chameleon'] },
    slitheryn: { id: 'slitheryn', nameKey: 'race_slitheryn', type: 'reptilian', traits: ['astrologer', 'hard_of_hearing', 'slow_digestion'] },
    // Avian
    arraak: { id: 'arraak', nameKey: 'race_arraak', type: 'avian', traits: ['resourceful', 'selenophobia'] },
    pterodacti: { id: 'pterodacti', nameKey: 'race_pterodacti', type: 'avian', traits: ['leathery', 'pessimistic'] },
    dracnid: { id: 'dracnid', nameKey: 'race_dracnid', type: 'avian', traits: ['hoarder', 'solitary'] },
    // Plant
    entish: { id: 'entish', nameKey: 'race_entish', type: 'plant', traits: ['kindling_kindred', 'pyrophobia', 'catnip'] },
    cacti: { id: 'cacti', nameKey: 'race_cacti', type: 'plant', traits: ['hyper', 'skittish'] },
    pinguicula: { id: 'pinguicula', nameKey: 'race_pinguicula', type: 'plant', traits: ['fragrant', 'sticky', 'anise'] },
    // Fungi
    sporgar: { id: 'sporgar', nameKey: 'race_sporgar', type: 'fungi', traits: ['infectious', 'parasite'] },
    shroomi: { id: 'shroomi', nameKey: 'race_shroomi', type: 'fungi', traits: ['toxic', 'nyctophilia'] },
    moldling: { id: 'moldling', nameKey: 'race_moldling', type: 'fungi', traits: ['infiltrator', 'hibernator'] },
    // Insectoid
    mantis: { id: 'mantis', nameKey: 'race_mantis', type: 'insectoid', traits: ['cannibalize', 'malnutrition'] },
    scorpid: { id: 'scorpid', nameKey: 'race_scorpid', type: 'insectoid', traits: ['claws', 'atrophy'] },
    antid: { id: 'antid', nameKey: 'race_antid', type: 'insectoid', traits: ['hivemind', 'tunneler'] },
};

export function getSpeciesForGenus(genusId) {
    return Object.values(SPECIES_DEF).filter((sp) => sp.type === genusId);
}

export function getCombinedTraitsForSpecies(speciesId) {
    const sp = SPECIES_DEF[speciesId];
    if (!sp) return [];
    const genus = GENUS_DEF[sp.type];
    const genusTraits = genus ? genus.traits : [];
    return [...genusTraits, ...sp.traits];
}
