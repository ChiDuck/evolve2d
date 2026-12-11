import { loc } from '../i18n/index.js';
import {
    canAffordTech,
    getAvailableTechs,
    getResearchedTechs,
    getTechCost,
} from '../systems/research.js';
import { getResourceDisplayNameKey } from '../systems/traits.js';

export function ResearchPanel({ state, onResearchTech }) {
    const lang = state.settings?.lang || 'en';
    const available = getAvailableTechs(state);
    const completed = getResearchedTechs(state);

    return (
        <div class="space-y-4 text-xs">
            <section class="space-y-2">
                <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                    {loc('ui_available_techs', null, lang)}
                </h3>

                {available.length === 0 ? (
                    <div class="rounded-xl bg-[#1d2021] border border-[#3c3836] p-3 text-[#a89984]">
                        {loc('ui_no_techs_available', null, lang)}
                    </div>
                ) : (
                    <div class="space-y-2">
                        {available.map((tech) => {
                            const costs = getTechCost(state, tech.id);
                            const affordable = canAffordTech(state, tech.id);
                            const eraKey = `ui_era_${tech.era}`;

                            return (
                                <div
                                    key={tech.id}
                                    class="rounded-xl bg-[#1d2021] border border-[#3c3836] p-2.5 flex flex-col gap-2"
                                >
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="font-bold text-[#fbf1c7]">
                                            {loc(`tech_${tech.id}`, null, lang)}
                                        </span>
                                        <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#282828] text-[#83a598] border border-[#3c3836]">
                                            {loc(eraKey, null, lang)}
                                        </span>
                                    </div>

                                    <div class="flex flex-wrap items-center justify-between gap-2">
                                        <div class="flex flex-wrap gap-1.5 text-[11px] font-mono-num">
                                            {Object.entries(costs).map(([resId, amt]) => {
                                                if (amt <= 0) return null;
                                                const have = state.resource?.[resId]?.amount ?? 0;
                                                const ok = have >= amt;
                                                return (
                                                    <span
                                                        key={resId}
                                                        class={`px-1.5 py-0.5 rounded bg-[#282828] border ${
                                                            ok
                                                                ? 'border-[#3c3836] text-[#ebdbb2]'
                                                                : 'border-[#fb4934]/40 text-[#fb4934]'
                                                        }`}
                                                    >
                                                        {loc(getResourceDisplayNameKey(state, resId), null, lang)}: {amt}
                                                    </span>
                                                );
                                            })}
                                        </div>

                                        <button
                                            type="button"
                                            disabled={!affordable}
                                            onClick={() => onResearchTech?.(tech.id)}
                                            class={`px-3 py-1 rounded-lg font-bold text-[11px] ${
                                                affordable ? 'game-btn-primary' : 'game-btn opacity-50'
                                            }`}
                                        >
                                            {loc('ui_research_btn', null, lang)}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {completed.length > 0 && (
                <section class="space-y-2 pt-2 border-t border-[#3c3836]">
                    <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                        {loc('ui_completed_techs', [completed.length], lang)}
                    </h3>
                    <div class="flex flex-wrap gap-1.5">
                        {completed.map((tech) => (
                            <span
                                key={tech.id}
                                class="text-[11px] px-2 py-0.5 rounded-full bg-[#1d2021] border border-[#b8bb26]/40 text-[#b8bb26]"
                            >
                                ✓ {loc(`tech_${tech.id}`, null, lang)}
                            </span>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
