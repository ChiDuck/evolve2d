import { loc } from '../i18n/index.js';
import { isAcceleratedActive } from '../core/clock.js';
import { GENUS_DEF, SPECIES_DEF } from '../data/species.js';
import { computeSettlementTier } from '../systems/planetaryBuildings.js';
import { getSeasonNameKey, getTempNameKey, getWeatherNameKey } from '../systems/seasons.js';

export function TopBar({
    state,
    devMode = false,
    devOpen = false,
    onToggleDev,
    onTogglePause,
    onToggleAccelerated,
    onSetLang,
    onSetDioramaMode,
    onToggleSound,
    onOpenSaveModal,
}) {
    const lang = state.settings.lang;
    const isPrehistoric = state.race.species === 'protoplasm';
    const stageLabel = loc(isPrehistoric ? 'ui_stage_prehistoric' : 'ui_stage_planetary', null, lang);
    const spDef = SPECIES_DEF[state.race.species];
    const speciesLabel = spDef ? loc(spDef.nameKey, null, lang) : loc('race_protoplasm', null, lang);
    const genusLabel = state.race.genus && GENUS_DEF[state.race.genus]
        ? loc(GENUS_DEF[state.race.genus].nameKey, null, lang)
        : null;
    const accelActive = isAcceleratedActive(state);

    const tier = !isPrehistoric ? computeSettlementTier(state) : null;
    const calendar = state.city?.calendar || {};
    const popRes = !isPrehistoric ? state.resource?.[state.race.species] : null;
    const popAmt = Math.floor(popRes?.amount ?? 0);
    const popMax = Math.floor(popRes?.max ?? 0);
    const morale = Math.round(state.city?.morale?.current ?? 100);

    return (
        <header class="bg-[#282828] border-b border-[#3c3836] px-3 py-2 sticky top-0 z-30 shadow-md">
            <div class="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#b8bb26] to-[#427b58] flex items-center justify-center shadow-inner border border-[#ebdbb2]/20">
                        <svg class="w-5 h-5 text-[#1d2021]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M12 2C7 5 7 9 12 12C17 15 17 19 12 22" stroke-linecap="round" />
                            <path d="M12 2C17 5 17 9 12 12C7 15 7 19 12 22" stroke-linecap="round" />
                            <line x1="8.5" y1="6" x2="15.5" y2="6" />
                            <line x1="8.5" y1="18" x2="15.5" y2="18" />
                        </svg>
                    </div>
                    <div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <h1 class="text-sm sm:text-base font-extrabold tracking-tight text-[#fbf1c7]">
                                EVOLVE <span class="text-[#b8bb26]">2D</span>
                            </h1>
                            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#3c3836] text-[#8ec07c] border border-[#504945]">
                                {stageLabel}
                            </span>
                            {tier && (
                                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#3c3836] text-[#83a598] border border-[#504945]">
                                    {loc(tier.nameKey, null, lang)}
                                </span>
                            )}
                            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#3c3836] text-[#fabd2f] border border-[#504945]">
                                {speciesLabel}{genusLabel ? ` · ${genusLabel}` : ''}
                            </span>
                        </div>
                        {isPrehistoric ? (
                            <div class="flex items-center gap-2.5 text-[11px] text-[#a89984] mt-0.5 font-mono-num">
                                <span>{loc('ui_day_counter', [state.stats.days], lang)}</span>
                                <span class="text-[#504945]">·</span>
                                <span>{loc('biome_grassland_name', null, lang)}</span>
                                <span class="text-[#504945]">·</span>
                                <span>{loc('universe_standard', null, lang)}</span>
                            </div>
                        ) : (
                            <div class="flex flex-wrap items-center gap-2 text-[11px] text-[#a89984] mt-0.5 font-mono-num">
                                <span>{loc('ui_year_day', [calendar.year ?? 0, calendar.day ?? state.stats?.days ?? 0], lang)}</span>
                                <span class="text-[#504945]">·</span>
                                <span>{loc(getSeasonNameKey(calendar.season ?? 0), null, lang)}</span>
                                <span class="text-[#504945]">·</span>
                                <span>
                                    {loc(getWeatherNameKey(calendar), null, lang)} ({loc(getTempNameKey(calendar), null, lang)})
                                </span>
                                <span class="text-[#504945]">·</span>
                                <span class="text-[#fbf1c7]">{loc('ui_pop_label', [popAmt, popMax], lang)}</span>
                                <span class="text-[#504945]">·</span>
                                <span class={morale >= 100 ? 'text-[#b8bb26]' : 'text-[#fe8019]'}>
                                    {loc('ui_morale_label', [morale], lang)}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div class="flex items-center gap-1.5 flex-wrap">
                    <div class="flex items-center rounded-lg bg-[#1d2021] border border-[#3c3836] p-0.5 text-[11px]">
                        {[
                            ['split', 'ui_diorama_split'],
                            ['strip', 'ui_diorama_strip'],
                            ['expanded', 'ui_diorama_expanded'],
                        ].map(([mode, key]) => (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => onSetDioramaMode(mode)}
                                class={`px-2 py-1 rounded-md font-semibold transition-colors ${
                                    state.settings.dioramaMode === mode
                                        ? 'bg-[#504945] text-[#fabd2f]'
                                        : 'text-[#a89984] hover:text-[#ebdbb2]'
                                }`}
                            >
                                {loc(key, null, lang)}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={onTogglePause}
                        class={`game-btn px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                            state.settings.pause ? 'border-[#fb4934] text-[#fb4934]' : ''
                        }`}
                    >
                        {state.settings.pause ? `▶ ${loc('ui_resume', null, lang)}` : `⏸ ${loc('ui_pause', null, lang)}`}
                    </button>

                    <button
                        type="button"
                        onClick={onToggleAccelerated}
                        disabled={state.settings.at <= 0}
                        class={`game-btn px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-bold ${
                            accelActive ? 'border-[#b8bb26] text-[#b8bb26]' : ''
                        }`}
                    >
                        ⚡{' '}
                        {state.settings.at > 0
                            ? loc('ui_accelerated', [state.settings.at], lang)
                            : loc('ui_accelerated_idle', null, lang)}
                    </button>

                    <button
                        type="button"
                        onClick={() => onSetLang(lang === 'vi' ? 'en' : 'vi')}
                        class="game-btn px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-bold text-[#83a598]"
                        title="VI / EN"
                    >
                        {lang.toUpperCase()}
                    </button>

                    <button
                        type="button"
                        onClick={onToggleSound}
                        class="game-btn px-2.5 py-1.5 rounded-lg text-xs"
                        aria-label="Sound"
                    >
                        {state.settings.sound ? '🔊' : '🔇'}
                    </button>

                    {devMode && (
                        <button
                            type="button"
                            onClick={onToggleDev}
                            class={`game-btn px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-extrabold ${
                                devOpen
                                    ? 'border-[#fe8019] text-[#fe8019]'
                                    : 'border-[#fe8019]/50 text-[#fe8019]'
                            }`}
                            title="Toggle Dev Mode Panel"
                        >
                            🛠 DEV
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onOpenSaveModal}
                        class="game-btn px-2.5 py-1.5 rounded-lg text-xs"
                        title={loc('ui_save_modal_title', null, lang)}
                    >
                        💾
                    </button>
                </div>
            </div>
        </header>
    );
}
