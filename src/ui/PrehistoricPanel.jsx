import { loc } from '../i18n/index.js';
import {
    canAffordCost,
    canEverAffordCost,
    getVisiblePrehistoricActions,
} from '../systems/prehistoric.js';
import { GENUS_DEF, SPECIES_DEF, getCombinedTraitsForSpecies } from '../data/species.js';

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
        <div class="space-y-4">
            {/* Canonical Manual Gathering Actions */}
            <div class="grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={onGatherRna}
                    disabled={!canGather}
                    class="game-btn-primary px-3 py-2.5 rounded-xl text-xs flex flex-col items-center gap-0.5"
                    title={loc('evo_rna', [1], lang)}
                >
                    <span class="font-extrabold">{loc('ui_gather_rna', null, lang)}</span>
                    <span class="text-[10px] opacity-90 font-mono-num">+1 RNA</span>
                </button>

                {state.resource.DNA.display ? (
                    <button
                        type="button"
                        onClick={onFormDna}
                        disabled={!canFormDna}
                        class="game-btn-accent px-3 py-2.5 rounded-xl text-xs flex flex-col items-center gap-0.5"
                        title={loc('evo_dna_effect', null, lang)}
                    >
                        <span class="font-extrabold">{loc('ui_form_dna', null, lang)}</span>
                        <span class="text-[10px] opacity-90 font-mono-num">2 RNA → 1 DNA</span>
                    </button>
                ) : (
                    <div class="rounded-xl border border-dashed border-[#3c3836] px-3 py-2.5 flex items-center justify-center text-[11px] text-[#a89984]">
                        DNA (2 RNA)
                    </div>
                )}
            </div>

            {/* Repeatable Cellular Structures */}
            {repeatables.length > 0 && (
                <div class="space-y-2">
                    {repeatables.map((action) => {
                        const cost = action.cost(state);
                        const affordable = canAffordCost(state, cost);
                        const capBlocked = !canEverAffordCost(state, cost);
                        const count = state.evolution[action.id]?.count || 0;
                        const effectText = loc(action.effectKey, action.effectVars(state), lang);

                        return (
                            <button
                                key={action.id}
                                type="button"
                                onClick={() => onBuyEvolution(action.id)}
                                disabled={!affordable}
                                title={`${loc(action.descKey, null, lang)} — ${effectText}`}
                                class={`w-full text-left game-btn rounded-xl p-2.5 flex flex-col gap-1 ${
                                    affordable ? 'border-[#8ec07c]/60' : ''
                                }`}
                            >
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-bold text-[#fbf1c7]">
                                        {loc(action.titleKey, null, lang)}
                                    </span>
                                    <span class="text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-[#1d2021] text-[#fabd2f] border border-[#504945]">
                                        {count}
                                    </span>
                                </div>
                                <div class="text-[11px] text-[#a89984]">{effectText}</div>
                                <div class="flex flex-wrap gap-1.5 pt-0.5">
                                    {Object.entries(cost).map(([resId, amt]) => {
                                        const hasEnough = (state.resource[resId]?.amount || 0) >= amt;
                                        const overCap = (state.resource[resId]?.max || 0) < amt;
                                        const colorClass = overCap
                                            ? 'text-[#fb4934]'
                                            : hasEnough
                                                ? 'text-[#b8bb26]'
                                                : 'text-[#fabd2f]';
                                        return (
                                            <span
                                                key={resId}
                                                class={`text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-[#1d2021] ${colorClass}`}
                                            >
                                                {resId}: {amt}
                                                {overCap ? ' (cap)' : ''}
                                            </span>
                                        );
                                    })}
                                    {capBlocked && (
                                        <span class="text-[10px] text-[#fb4934] self-center">▲</span>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Evolutionary Milestones & Genus Branches */}
            {milestones.length > 0 && (
                <div class="space-y-2 pt-1 border-t border-[#3c3836]">
                    {milestones.map((action) => {
                        const cost = action.cost(state);
                        const affordable = canAffordCost(state, cost);
                        const effectText = loc(action.effectKey, action.effectVars(state), lang);

                        return (
                            <button
                                key={action.id}
                                type="button"
                                onClick={() => onBuyEvolution(action.id)}
                                disabled={!affordable}
                                title={loc(action.descKey, null, lang)}
                                class={`w-full text-left game-btn rounded-xl p-3 flex flex-col gap-1 border ${
                                    action.isSentience
                                        ? 'border-[#b8bb26]'
                                        : 'border-[#d3869b]/60'
                                } ${affordable ? 'pulse-ready' : ''}`}
                            >
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-extrabold text-[#fabd2f]">
                                        {loc(action.titleKey, null, lang)}
                                    </span>
                                    <span class="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1d2021] text-[#d3869b]">
                                        {action.isSentience ? 'Sentience' : 'Evolution'}
                                    </span>
                                </div>
                                <div class="text-[11px] text-[#ebdbb2]">{effectText}</div>
                                <div class="flex flex-wrap gap-1.5 pt-0.5">
                                    {Object.entries(cost).map(([resId, amt]) => {
                                        const hasEnough = (state.resource[resId]?.amount || 0) >= amt;
                                        const overCap = (state.resource[resId]?.max || 0) < amt;
                                        const colorClass = overCap
                                            ? 'text-[#fb4934]'
                                            : hasEnough
                                                ? 'text-[#b8bb26]'
                                                : 'text-[#fabd2f]';
                                        return (
                                            <span
                                                key={resId}
                                                class={`text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-[#1d2021] ${colorClass}`}
                                            >
                                                {resId}: {amt}
                                                {overCap ? ' (cap)' : ''}
                                            </span>
                                        );
                                    })}
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
