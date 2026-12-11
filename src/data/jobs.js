// Canonical M1.1 Planetary Job Definitions. Pure JS, zero DOM/Preact imports.

export const JOB_DEFS = [
    { id: 'unemployed', impact: 0, stress: 0, defaultMax: -1, canBeDefault: true },
    { id: 'hunter', impact: 0, stress: 0, defaultMax: -1, canBeDefault: true },
    { id: 'forager', impact: 0, stress: 0, defaultMax: -1, canBeDefault: true },
    { id: 'farmer', impact: 0.82, stress: 5, defaultMax: -1, canBeDefault: true },
    { id: 'lumberjack', impact: 1, stress: 5, defaultMax: -1, canBeDefault: true },
    { id: 'quarry_worker', impact: 1, stress: 5, defaultMax: -1, canBeDefault: true },
    { id: 'miner', impact: 1, stress: 4, defaultMax: 0, canBeDefault: false },
    { id: 'coal_miner', impact: 0.2, stress: 4, defaultMax: 0, canBeDefault: false },
    { id: 'cement_worker', impact: 0.4, stress: 5, defaultMax: 0, canBeDefault: false },
    { id: 'entertainer', impact: 1, stress: 10, defaultMax: 0, canBeDefault: false },
    { id: 'professor', impact: 0.5, stress: 6, defaultMax: 0, canBeDefault: false },
    { id: 'scientist', impact: 1, stress: 5, defaultMax: 0, canBeDefault: false },
    { id: 'banker', impact: 0.1, stress: 6, defaultMax: 0, canBeDefault: false },
    { id: 'craftsman', impact: 1, stress: 5, defaultMax: 0, canBeDefault: false },
];

export const JOB_MAP = Object.fromEntries(JOB_DEFS.map((j) => [j.id, j]));
