import { loc } from '../i18n/index.js';
import {
    canAffordCost,
    canEverAffordCost,
    getVisiblePrehistoricActions,
} from '../systems/prehistoric.js';
import { GENUS_DEF, SPECIES_DEF, getCombinedTraitsForSpecies } from '../data/species.js';

function computeEvolutionStep(state) {
    if (state.race.species !== 'protoplasm') return 5;
    if (state.tech.evo === 7 && state.evolution.final === 100) return 4;
    if ((state.tech.evo || 0) >= 5) return 3;
    if ((state.tech.evo || 0) >= 2) return 2;
    if (state.evolution.organelles || state.evolution.nucleus || state.evolution.mitochondria) return 1;
    return 0;
}

function getNextUnlockHintKey(state) {
    if (!state.evolution.dna) return 'ui_next_hint_dna';
    if (!state.evolution.membrane) return 'ui_next_hint_membrane';
    if (!state.evolution.organelles) return 'ui_next_hint_organelles';
    if (!state.evolution.nucleus) return 'ui_next_hint_nucleus';
    if (!state.evolution.eukaryotic_cell) return 'ui_next_hint_eukaryotic';
    if (!state.evolution.mitochondria) return 'ui_next_hint_mitochondria';
    return 'ui_next_hint_milestones';
}

function getAffordabilityProgress(state, costObj) {
    const entries = Object.entries(costObj);
    if (entries.length === 0) return 1;
    let minRatio = 1;
    for (const [resId, amt] of entries) {
        if (amt <= 0) continue;
        const have = state.resource[resId]?.amount || 0;
        minRatio = Math.min(minRatio, Math.max(0, Math.min(1, have / amt)));
    }
    return minRatio;
}

function formatEtaSeconds(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return null;
    const s = Math.ceil(sec);
    if (s < 60) return `~${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `~${m}m ${rem}s` : `~${m}m`;
}

function getAffordabilityEta(state, costObj) {
    let maxWait = 0;
    for (const [resId, amt] of Object.entries(costObj)) {
        const res = state.resource[resId];
        if (!res) return null;
        if (res.max < amt) return null;
        const deficit = amt - res.amount;
        if (deficit <= 0) continue;
        if (res.diff <= 0) return null;
        maxWait = Math.max(maxWait, deficit / res.diff);
    }
    return maxWait > 0 ? formatEtaSeconds(maxWait) : null;
}

function EvolutionStepper({ state, lang }) {
    const activeStep = computeEvolutionStep(state);
    const steps = [
        'ui_step_molecules',
        'ui_step_cell',
        'ui_step_branch',
        'ui_step_genus',
        'ui_step_sentience',
    ];
    const hintKey = getNextUnlockHintKey(state);

    return (
        <div class="rounded-xl bg-[#1d2021] border border-[#3c3836] p-2.5 space-y-2">
            <div class="flex items-center justify-between text-[11px]">
                <span class="font-bold uppercase tracking-wider text-[#a89984]">
                    {loc('ui_roadmap_title', null, lang)}
                </span>
                <span class="font-mono-num text-[#8ec07c] font-semibold">
                    {Math.min(activeStep + 1, steps.length)}/{steps.length}
                </span>
            </div>
            <div class="grid grid-cols-5 gap-1">
                {steps.map((key, idx) => {
                    const done = idx < activeStep;
                    const current = idx === activeStep;
                    return (
                        <div key={key} class="flex flex-col gap-1">
                            <div
                                class={`h-1.5 rounded-full transition-colors ${
                                    done
                                        ? 'bg-[#b8bb26]'
                                        : current
                                            ? 'bg-[#fabd2f]'
                                            : 'bg-[#3c3836]'
                                }`}
                            />
                            <span
                                class={`text-[10px] truncate text-center ${
                                    current
                                        ? 'text-[#fabd2f] font-bold'
                                        : done
                                            ? 'text-[#b8bb26]'
                                            : 'text-[#a89984]/70'
                                }`}
                            >
                                {loc(key, null, lang)}
                            </span>
                        </div>
                    );
                })}
            </div>
            {state.race.species === 'protoplasm' && (
                <div class="text-[11px] text-[#83a598] bg-[#282828] border border-[#3c3836] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                    <span>💡</span>
                    <span>{loc(hintKey, null, lang)}</span>
                </div>
            )}
        </div>
    );
}

export function PrehistoricPanel({ state, onGatherRna, onFormDna, onBuyEvolution, onNewRun }) {
    const lang = state.settings.lang;

    // Sentience completed -> Planetary handoff card (M1.1 continuation)
    if (state.race.species !== 'protoplasm') {
        const sp = SPECIES_DEF[state.race.species];
        const gn = GENUS_DEF[state.race.genus];
        const spName = sp ? loc(sp.nameKey, null, lang) : state.race.species;
        const gnName = gn ? loc(gn.nameKey, null, lang) : state.race.genus || '';
        const traits = getCombinedTraitsForSpecies(state.race.species);

        return (
            <div class="space-y-4">
                <EvolutionStepper state={state} lang={lang} />
                <div class="rounded-2xl border-2 border-[#b8bb26] bg-[#1d2021] p-4 space-y-3 shadow-lg">
                    <div class="flex items-center gap-2">
                        <span class="text-xl">✨</span>
                        <h2 class="text-base font-extrabold text-[#b8bb26]">
                            {loc('ui_sentience_banner_title', null, lang)}
                        </h2>
                    </div>
                    <p class="text-sm text-[#ebdbb2] leading-relaxed">
                        {loc('ui_sentience_banner_desc', [spName, gnName], lang)}
                    </p>
                    <div class="space-y-1.5 pt-1">
                        <div class="text-xs font-bold uppercase tracking-wider text-[#a89984]">
                            {loc('ui_traits_label', null, lang)}
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            {traits.map((traitId) => (
                                <span
                                    key={traitId}
                                    class="text-xs px-2.5 py-1 rounded-full bg-[#3c3836] border border-[#504945] text-[#fabd2f] font-medium"
                                >
                                    {loc(`trait_${traitId}_name`, null, lang)}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div class="pt-2">
                        <button
                            type="button"
                            onClick={onNewRun}
                            class="game-btn-primary px-4 py-2 rounded-xl text-xs"
                        >
                            {loc('ui_new_prehistoric_run', null, lang)}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const visibleActions = getVisiblePrehistoricActions(state);
    const repeatables = visibleActions.filter((a) => a.repeatable);
    const milestones = visibleActions.filter((a) => !a.repeatable);

    const canGather = state.resource.RNA.amount < state.resource.RNA.max;
    const canFormDna =
        state.resource.DNA.display &&
        state.resource.RNA.amount >= 2 &&
        state.resource.DNA.amount < state.resource.DNA.max;

    return (
        <div class="space-y-3.5">
            <EvolutionStepper state={state} lang={lang} />

            {/* Canonical Manual Gathering Actions */}
            <div class="grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={onGatherRna}
                    disabled={!canGather}
                    class="game-btn-primary px-3 py-2.5 rounded-xl text-xs flex flex-col items-center gap-0.5 relative"
                    title={loc('evo_rna', [1], lang)}
                >
                    <span class="font-extrabold flex items-center gap-1.5">
                        {loc('ui_gather_rna', null, lang)}
                        <kbd class="kbd-badge">R</kbd>
                    </span>
                    <span class="text-[10px] opacity-90 font-mono-num">+1 RNA</span>
                </button>

                {state.resource.DNA.display ? (
                    <button
                        type="button"
                        onClick={onFormDna}
                        disabled={!canFormDna}
                        class="game-btn-accent px-3 py-2.5 rounded-xl text-xs flex flex-col items-center gap-0.5 relative"
                        title={loc('evo_dna_effect', null, lang)}
                    >
                        <span class="font-extrabold flex items-center gap-1.5">
                            {loc('ui_form_dna', null, lang)}
                            <kbd class="kbd-badge">F</kbd>
                        </span>
                        <span class="text-[10px] opacity-90 font-mono-num">2 RNA → 1 DNA</span>
                    </button>
                ) : (
                    <div class="rounded-xl border border-dashed border-[#3c3836] bg-[#1d2021]/60 px-3 py-2.5 flex items-center justify-center text-[11px] text-[#a89984] font-mono-num">
                        DNA (2 RNA)
                    </div>
                )}
            </div>

            {/* Repeatable Cellular Structures */}
            {repeatables.length > 0 && (
                <div class="space-y-2">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-[#a89984] px-0.5">
                        {loc('ui_section_structures', null, lang)}
                    </div>
                    <div class="space-y-2">
                        {repeatables.map((action) => {
                            const cost = action.cost(state);
                            const affordable = canAffordCost(state, cost);
                            const capBlocked = !canEverAffordCost(state, cost);
                            const progress = getAffordabilityProgress(state, cost);
                            const eta = affordable ? null : getAffordabilityEta(state, cost);
                            const count = state.evolution[action.id]?.count || 0;
                            const effectText = loc(action.effectKey, action.effectVars(state), lang);

                            return (
                                <button
                                    key={action.id}
                                    type="button"
                                    onClick={() => onBuyEvolution(action.id)}
                                    disabled={!affordable}
                                    title={loc(action.descKey, null, lang)}
                                    class={`w-full text-left game-btn rounded-xl p-2.5 pb-3 flex flex-col gap-1 relative overflow-hidden ${
                                        affordable ? 'border-[#8ec07c]/80' : ''
                                    }`}
                                >
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="text-xs font-bold text-[#fbf1c7]">
                                            {loc(action.titleKey, null, lang)}
                                        </span>
                                        <div class="flex items-center gap-1.5">
                                            {eta && (
                                                <span class="text-[10px] font-mono-num text-[#83a598]">
                                                    {eta}
                                                </span>
                                            )}
                                            <span class="text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-[#1d2021] text-[#fabd2f] border border-[#504945]">
                                                {count}
                                            </span>
                                        </div>
                                    </div>
                                    <div class="text-[11px] text-[#a89984] leading-snug">{effectText}</div>
                                    <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                                        {Object.entries(cost).map(([resId, amt]) => {
                                            const hasEnough = (state.resource[resId]?.amount || 0) >= amt;
                                            const overCap = (state.resource[resId]?.max || 0) < amt;
                                            const colorClass = overCap
                                                ? 'text-[#fb4934] border-[#fb4934]/40'
                                                : hasEnough
                                                    ? 'text-[#b8bb26] border-[#b8bb26]/30'
                                                    : 'text-[#fabd2f] border-[#3c3836]';
                                            return (
                                                <span
                                                    key={resId}
                                                    class={`text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-[#1d2021] border ${colorClass}`}
                                                >
                                                    {resId}: {amt}
                                                </span>
                                            );
                                        })}
                                        {capBlocked && (
                                            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#cc241d]/20 text-[#fb4934] border border-[#fb4934]/30">
                                                {loc('ui_cap_required', null, lang)}
                                            </span>
                                        )}
                                    </div>
                                    {/* Subtle bottom affordability bar */}
                                    <div class="absolute bottom-0 left-0 right-0 h-1 bg-[#141617]">
                                        <div
                                            class="h-full transition-[width] duration-150"
                                            style={{
                                                width: `${Math.round(progress * 100)}%`,
                                                backgroundColor: capBlocked
                                                    ? '#fb4934'
                                                    : affordable
                                                        ? '#b8bb26'
                                                        : '#83a598',
                                            }}
                                        />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Evolutionary Milestones & Genus Branches */}
            {milestones.length > 0 && (
                <div class="space-y-2 pt-1 border-t border-[#3c3836]">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-[#d3869b] px-0.5">
                        {loc('ui_section_milestones', null, lang)}
                    </div>
                    {milestones.map((action) => {
                        const cost = action.cost(state);
                        const affordable = canAffordCost(state, cost);
                        const capBlocked = !canEverAffordCost(state, cost);
                        const progress = getAffordabilityProgress(state, cost);
                        const eta = affordable ? null : getAffordabilityEta(state, cost);
                        const effectText = loc(action.effectKey, action.effectVars(state), lang);

                        return (
                            <button
                                key={action.id}
                                type="button"
                                onClick={() => onBuyEvolution(action.id)}
                                disabled={!affordable}
                                title={loc(action.descKey, null, lang)}
                                class={`w-full text-left game-btn rounded-xl p-3 pb-3.5 flex flex-col gap-1 relative overflow-hidden border ${
                                    action.isSentience ? 'border-[#b8bb26]' : 'border-[#d3869b]/60'
                                } ${affordable ? 'pulse-ready' : ''}`}
                            >
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-extrabold text-[#fabd2f]">
                                        {loc(action.titleKey, null, lang)}
                                    </span>
                                    <div class="flex items-center gap-1.5">
                                        {eta && (
                                            <span class="text-[10px] font-mono-num text-[#83a598]">
                                                {eta}
                                            </span>
                                        )}
                                        <span class="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1d2021] text-[#d3869b] border border-[#504945]">
                                            {action.isSentience ? 'Sentience' : 'Evolution'}
                                        </span>
                                    </div>
                                </div>
                                <div class="text-[11px] text-[#ebdbb2] leading-snug">{effectText}</div>
                                <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {Object.entries(cost).map(([resId, amt]) => {
                                        const hasEnough = (state.resource[resId]?.amount || 0) >= amt;
                                        const overCap = (state.resource[resId]?.max || 0) < amt;
                                        const colorClass = overCap
                                            ? 'text-[#fb4934] border-[#fb4934]/40'
                                            : hasEnough
                                                ? 'text-[#b8bb26] border-[#b8bb26]/30'
                                                : 'text-[#fabd2f] border-[#3c3836]';
                                        return (
                                            <span
                                                key={resId}
                                                class={`text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-[#1d2021] border ${colorClass}`}
                                            >
                                                {resId}: {amt}
                                            </span>
                                        );
                                    })}
                                    {capBlocked && (
                                        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#cc241d]/20 text-[#fb4934] border border-[#fb4934]/30">
                                            {loc('ui_cap_required', null, lang)}
                                        </span>
                                    )}
                                </div>
                                <div class="absolute bottom-0 left-0 right-0 h-1 bg-[#141617]">
                                    <div
                                        class="h-full transition-[width] duration-150"
                                        style={{
                                            width: `${Math.round(progress * 100)}%`,
                                            backgroundColor: capBlocked
                                                ? '#fb4934'
                                                : affordable
                                                    ? '#b8bb26'
                                                    : '#d3869b',
                                        }}
                                    />
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
