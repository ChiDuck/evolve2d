import { loc } from '../i18n/index.js';
import {
    buyBuilding,
    canAffordBuilding,
    getBuildingCost,
    getVisibleBuildings,
} from '../systems/planetaryBuildings.js';
import { isManualGatherAllowed } from '../systems/planetaryEconomy.js';
import { getResourceDisplayNameKey } from '../systems/traits.js';

const BUILDING_TITLE_KEYS = {
    basic_housing: 'city_basic_housing_title',
    cottage: 'city_cottage_title1',
    shed: 'city_shed_title1',
    storage_yard: 'city_storage_yard',
    warehouse: 'city_warehouse',
    silo: 'city_silo',
    smokehouse: 'city_smokehouse',
    lodge: 'city_lodge',
    compost_heap: 'city_compost_heap',
    farm: 'city_farm',
    lumber_yard: 'city_lumber_yard',
    sawmill: 'city_sawmill',
    rock_quarry: 'city_rock_quarry',
    cement_plant: 'city_cement_plant',
    mine: 'city_mine',
    coal_mine: 'city_coal_mine',
    foundry: 'city_foundry',
    library: 'city_library',
    university: 'city_university',
    wardenclyffe: 'city_wardenclyffe',
    amphitheatre: 'city_amphitheatre',
    bank: 'city_bank',
};

const MANUAL_GATHER_RESOURCES = [
    { id: 'Food', icon: '🌾' },
    { id: 'Lumber', icon: '🪵' },
    { id: 'Stone', icon: '🪨' },
];

export function CityPanel({ state, onGatherResource, onBuyBuilding, onToggleBuilding }) {
    const lang = state.settings?.lang || 'en';
    const buildings = getVisibleBuildings(state);
    const gatherables = MANUAL_GATHER_RESOURCES.filter((r) => isManualGatherAllowed(state, r.id));

    return (
        <div class="space-y-4 text-xs">
            {gatherables.length > 0 && (
                <section class="space-y-2">
                    <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                        {loc('ui_manual_gather_section', null, lang)}
                    </h3>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {gatherables.map(({ id, icon }) => {
                            const label = loc(getResourceDisplayNameKey(state, id), null, lang);
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => onGatherResource?.(id, 1)}
                                    class="game-btn px-3 py-2 rounded-xl font-bold text-[#fbf1c7] flex items-center justify-center gap-1.5"
                                >
                                    <span>{icon}</span>
                                    <span>{loc('city_gather', [label], lang)}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}

            <section class="space-y-2">
                <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                    {loc('ui_buildings_section', null, lang)}
                </h3>

                {buildings.length === 0 ? (
                    <div class="rounded-xl bg-[#1d2021] border border-[#3c3836] p-3 text-[#a89984]">
                        {loc('ui_no_buildings', null, lang)}
                    </div>
                ) : (
                    <div class="space-y-2">
                        {buildings.map((def) => {
                            const count = state.city?.[def.id]?.count ?? 0;
                            const activeOn = state.city?.[def.id]?.on ?? 0;
                            const costs = getBuildingCost(state, def.id);
                            const affordable = canAffordBuilding(state, def.id);
                            const titleKey = BUILDING_TITLE_KEYS[def.id] || `city_${def.id}`;
                            const eraKey = `ui_era_${def.era}`;

                            return (
                                <div
                                    key={def.id}
                                    class="rounded-xl bg-[#1d2021] border border-[#3c3836] p-2.5 flex flex-col gap-2"
                                >
                                    <div class="flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-2">
                                            <span class="font-bold text-[#fbf1c7]">
                                                {loc(titleKey, null, lang)}
                                            </span>
                                            <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#282828] text-[#a89984] border border-[#3c3836]">
                                                {loc(eraKey, null, lang)}
                                            </span>
                                        </div>
                                        <span class="font-mono-num font-bold text-[#fabd2f]">
                                            {count}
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

                                        <div class="flex items-center gap-1.5">
                                            {def.toggleable && count > 0 && (
                                                <div class="flex items-center gap-1 bg-[#282828] border border-[#3c3836] rounded-lg px-1.5 py-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => onToggleBuilding?.(def.id, -1)}
                                                        disabled={activeOn <= 0}
                                                        class="px-1 font-bold text-[#ebdbb2] disabled:opacity-40"
                                                    >
                                                        -
                                                    </button>
                                                    <span class="text-[10px] font-mono-num text-[#8ec07c]">
                                                        {loc('ui_active_count', [activeOn, count], lang)}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => onToggleBuilding?.(def.id, 1)}
                                                        disabled={activeOn >= count}
                                                        class="px-1 font-bold text-[#ebdbb2] disabled:opacity-40"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            )}

                                            <button
                                                type="button"
                                                disabled={!affordable}
                                                onClick={() =>
                                                    onBuyBuilding
                                                        ? onBuyBuilding(def.id)
                                                        : buyBuilding(state, def.id)
                                                }
                                                class={`px-3 py-1 rounded-lg font-bold text-[11px] ${
                                                    affordable ? 'game-btn-primary' : 'game-btn opacity-50'
                                                }`}
                                            >
                                                +1
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
