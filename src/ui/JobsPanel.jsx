import { loc } from '../i18n/index.js';
import { JOB_DEFS } from '../data/jobs.js';
import { CRAFT_RECIPES } from '../data/recipes.js';
import { getCraftCost, getCraftInputRes } from '../systems/planetaryEconomy.js';
import { getResourceDisplayNameKey, hasTrait } from '../systems/traits.js';

export function JobsPanel({
    state,
    onAssignJob,
    onAssignCraftsman,
    onSetDefaultJob,
    onCraftResource,
}) {
    const lang = state.settings?.lang || 'en';
    const civic = state.civic || {};
    const defaultJob = civic.d_job || 'unemployed';
    const freeCitizens = civic.free ?? 0;

    const visibleJobs = JOB_DEFS.filter((job) => {
        const entry = civic[job.id];
        if (job.id === 'unemployed') return true;
        if (job.id === 'hunter' && hasTrait(state, 'carnivore')) return true;
        return Boolean(entry && (entry.display || (entry.workers ?? 0) > 0));
    });

    const visibleRecipes = CRAFT_RECIPES.filter((recipe) => {
        if (recipe.disabledIfTrait && hasTrait(state, recipe.disabledIfTrait)) {
            return false;
        }
        return true;
    });

    const craftsman = civic.craftsman;
    const showCraftsmen = Boolean(craftsman?.display);

    return (
        <div class="space-y-4 text-xs">
            <section class="space-y-2">
                <div class="flex items-center justify-between">
                    <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                        {loc('ui_jobs_section', null, lang)}
                    </h3>
                    <span class="font-mono-num text-[11px] font-bold text-[#8ec07c]">
                        {loc('ui_free_citizens', [freeCitizens], lang)}
                    </span>
                </div>

                <div class="space-y-1.5">
                    {visibleJobs.map((job) => {
                        const entry = civic[job.id] || { workers: 0, max: job.defaultMax };
                        const workers = entry.workers ?? 0;
                        const max = entry.max ?? job.defaultMax;
                        const isDefault = defaultJob === job.id;
                        const canAdd =
                            !isDefault &&
                            freeCitizens > 0 &&
                            (max === -1 || workers < max);
                        const canSub = !isDefault && workers > 0;

                        return (
                            <div
                                key={job.id}
                                class="rounded-xl bg-[#1d2021] border border-[#3c3836] px-2.5 py-2 flex items-center justify-between gap-2"
                            >
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="font-bold text-[#fbf1c7] truncate">
                                        {loc(`job_${job.id}`, null, lang)}
                                    </span>
                                    {isDefault ? (
                                        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#b8bb26]/20 text-[#b8bb26] border border-[#b8bb26]/40">
                                            {loc('ui_default_job_label', null, lang)}
                                        </span>
                                    ) : (
                                        job.canBeDefault && (
                                            <button
                                                type="button"
                                                onClick={() => onSetDefaultJob?.(job.id)}
                                                class="text-[10px] px-1.5 py-0.5 rounded bg-[#282828] text-[#a89984] hover:text-[#ebdbb2] border border-[#3c3836]"
                                            >
                                                {loc('ui_set_default_job', null, lang)}
                                            </button>
                                        )
                                    )}
                                </div>

                                <div class="flex items-center gap-1.5 font-mono-num">
                                    {!isDefault && (
                                        <button
                                            type="button"
                                            disabled={!canSub}
                                            onClick={() => onAssignJob?.(job.id, -1)}
                                            class="game-btn px-2 py-0.5 rounded font-bold disabled:opacity-40"
                                        >
                                            -
                                        </button>
                                    )}
                                    <span class="min-w-[44px] text-center font-bold text-[#fabd2f]">
                                        {max === -1 ? workers : `${workers}/${max}`}
                                    </span>
                                    {!isDefault && (
                                        <button
                                            type="button"
                                            disabled={!canAdd}
                                            onClick={() => onAssignJob?.(job.id, 1)}
                                            class="game-btn px-2 py-0.5 rounded font-bold disabled:opacity-40"
                                        >
                                            +
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section class="space-y-2 pt-2 border-t border-[#3c3836]">
                <div class="flex items-center justify-between">
                    <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                        {loc('ui_crafting_section', null, lang)}
                    </h3>
                    {showCraftsmen && (
                        <span class="font-mono-num text-[11px] font-bold text-[#fabd2f]">
                            {loc('ui_craftsman_pool', [craftsman.workers ?? 0, craftsman.max ?? 0], lang)}
                        </span>
                    )}
                </div>

                <div class="space-y-2">
                    {visibleRecipes.map((recipe) => {
                        const resName = loc(getResourceDisplayNameKey(state, recipe.id), null, lang);
                        const inputRes = getCraftInputRes(state, recipe.id);
                        const inputCost = getCraftCost(state, recipe.id, true);
                        const inputName = loc(getResourceDisplayNameKey(state, inputRes), null, lang);
                        const owned = Math.floor(state.resource?.[recipe.id]?.amount ?? 0);
                        const haveInput = state.resource?.[inputRes]?.amount ?? 0;
                        const assigned = craftsman?.assigned?.[recipe.id] ?? 0;

                        return (
                            <div
                                key={recipe.id}
                                class="rounded-xl bg-[#1d2021] border border-[#3c3836] p-2.5 space-y-2"
                            >
                                <div class="flex items-center justify-between">
                                    <div>
                                        <span class="font-bold text-[#fbf1c7]">{resName}</span>
                                        <span class="ml-2 text-[11px] text-[#a89984] font-mono-num">
                                            ({owned})
                                        </span>
                                    </div>
                                    <span class="text-[11px] font-mono-num text-[#a89984]">
                                        {loc('ui_craft_cost', [inputCost, inputName], lang)}
                                    </span>
                                </div>

                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            disabled={haveInput < inputCost}
                                            onClick={() => onCraftResource?.(recipe.id, 1)}
                                            class="game-btn px-2.5 py-1 rounded-lg font-bold text-[#fabd2f] disabled:opacity-40"
                                        >
                                            {loc('ui_craft_one', null, lang)}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={haveInput < inputCost * 5}
                                            onClick={() => onCraftResource?.(recipe.id, 5)}
                                            class="game-btn px-2.5 py-1 rounded-lg font-bold text-[#fabd2f] disabled:opacity-40"
                                        >
                                            {loc('ui_craft_five', null, lang)}
                                        </button>
                                    </div>

                                    {showCraftsmen && (
                                        <div class="flex items-center gap-1.5 font-mono-num">
                                            <button
                                                type="button"
                                                disabled={assigned <= 0}
                                                onClick={() => onAssignCraftsman?.(recipe.id, -1)}
                                                class="game-btn px-2 py-0.5 rounded font-bold disabled:opacity-40"
                                            >
                                                -
                                            </button>
                                            <span class="min-w-[24px] text-center font-bold text-[#8ec07c]">
                                                {assigned}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={
                                                    freeCitizens <= 0 ||
                                                    (craftsman.workers ?? 0) >= (craftsman.max ?? 0)
                                                }
                                                onClick={() => onAssignCraftsman?.(recipe.id, 1)}
                                                class="game-btn px-2 py-0.5 rounded font-bold disabled:opacity-40"
                                            >
                                                +
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
