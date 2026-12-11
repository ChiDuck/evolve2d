import { useState } from 'preact/hooks';
import { GENUS_DEF } from '../data/species.js';
import { PLANETARY_EVENTS } from '../data/events.js';
import { loc } from '../i18n/index.js';

export function DevModePanel({ state, devActions, onHardReset, onClose }) {
    const [selectedGenus, setSelectedGenus] = useState('humanoid');
    const [selectedEvent, setSelectedEvent] = useState(PLANETARY_EVENTS[0]?.id || 'inspiration');
    const lang = state.settings.lang;
    const isPrehistoric = state.race.species === 'protoplasm';

    return (
        <div class="fixed bottom-4 right-4 z-50 w-[320px] max-w-[92vw] rounded-2xl border-2 border-[#fe8019] bg-[#1d2021]/95 backdrop-blur-md shadow-2xl overflow-hidden">
            <div class="flex items-center justify-between px-3 py-2 bg-[#fe8019]/15 border-b border-[#fe8019]/40">
                <div class="flex items-center gap-2">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#fe8019] text-[#1d2021]">
                        DEV MODE
                    </span>
                    <span class="text-[11px] font-mono-num text-[#ebdbb2]">
                        evo:{state.tech.evo || 0} · {state.race.species}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    class="text-[#a89984] hover:text-[#fbf1c7] text-base font-bold px-1"
                    aria-label="Close Dev Mode"
                >
                    &times;
                </button>
            </div>

            <div class="p-3 space-y-2.5 text-xs">
                {/* Resources & Time */}
                <div class="grid grid-cols-2 gap-1.5">
                    <button
                        type="button"
                        onClick={() => devActions.onDevFillResources?.()}
                        class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#8ec07c]"
                    >
                        {isPrehistoric ? 'Fill RNA/DNA' : 'Fill Resources'}
                    </button>
                    <button
                        type="button"
                        disabled={!isPrehistoric}
                        onClick={() => devActions.onDevBoostCellular?.()}
                        class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#fabd2f]"
                    >
                        +Boost Cell Caps
                    </button>
                    <button
                        type="button"
                        onClick={() => devActions.onDevTimeWarp?.(30)}
                        class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#83a598]"
                    >
                        ⏩ Warp +30s
                    </button>
                    <button
                        type="button"
                        onClick={() => devActions.onDevAddAT?.(120)}
                        class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#b8bb26]"
                    >
                        ⚡ +120d AT
                    </button>
                </div>

                {/* Stage Jumps */}
                <div class="pt-2 border-t border-[#3c3836] space-y-2">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-[#a89984]">
                        Quick Stage Jump
                    </div>

                    <button
                        type="button"
                        disabled={!isPrehistoric}
                        onClick={() => devActions.onDevJumpGenusFork?.()}
                        class="w-full game-btn px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-[#d3869b]"
                    >
                        Jump → Genus Fork (evo 5)
                    </button>

                    <div class="flex items-center gap-1.5">
                        <select
                            value={selectedGenus}
                            onChange={(e) => setSelectedGenus(e.currentTarget.value)}
                            class="flex-1 rounded-lg bg-[#282828] border border-[#504945] px-2 py-1.5 text-[11px] text-[#ebdbb2] focus:outline-none focus:border-[#fe8019]"
                        >
                            {Object.keys(GENUS_DEF).map((gId) => (
                                <option key={gId} value={gId}>
                                    {loc(GENUS_DEF[gId].nameKey, null, lang)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-1.5">
                        <button
                            type="button"
                            disabled={!isPrehistoric}
                            onClick={() => devActions.onDevJumpSentienceReady?.(selectedGenus)}
                            class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#fabd2f]"
                        >
                            Sentience Ready
                        </button>
                        <button
                            type="button"
                            disabled={!isPrehistoric}
                            onClick={() => devActions.onDevTriggerSentience?.(selectedGenus)}
                            class="game-btn-primary px-2 py-1.5 rounded-lg text-[11px]"
                        >
                            Trigger Sentience
                        </button>
                    </div>
                </div>

                {!isPrehistoric && (
                    <div class="pt-2 border-t border-[#3c3836] space-y-2">
                        <div class="text-[10px] font-bold uppercase tracking-wider text-[#a89984]">
                            Planetary QA Presets
                        </div>

                        <div class="grid grid-cols-3 gap-1.5">
                            <button
                                type="button"
                                onClick={() => devActions.onDevAddCitizens?.(5)}
                                class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#8ec07c]"
                            >
                                +5 Citizens
                            </button>
                            <button
                                type="button"
                                onClick={() => devActions.onDevUnlockEra?.('civilized')}
                                class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#83a598]"
                            >
                                Unlock Civilized
                            </button>
                            <button
                                type="button"
                                onClick={() => devActions.onDevUnlockEra?.('discovery')}
                                class="game-btn px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#d3869b]"
                            >
                                Unlock Discovery
                            </button>
                        </div>

                        <div class="flex items-center gap-1.5">
                            <select
                                value={selectedEvent}
                                onChange={(e) => setSelectedEvent(e.currentTarget.value)}
                                class="flex-1 rounded-lg bg-[#282828] border border-[#504945] px-2 py-1.5 text-[11px] text-[#ebdbb2] focus:outline-none focus:border-[#fe8019]"
                            >
                                {PLANETARY_EVENTS.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.id}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => devActions.onDevTriggerEvent?.(selectedEvent)}
                                class="game-btn-primary px-2.5 py-1.5 rounded-lg text-[11px]"
                            >
                                Trigger Event
                            </button>
                        </div>
                    </div>
                )}

                <div class="pt-2 border-t border-[#3c3836] flex items-center justify-between">
                    <span class="text-[10px] font-mono-num text-[#a89984]">VITE_DEV_MODE=true</span>
                    <button
                        type="button"
                        onClick={() => onHardReset?.()}
                        class="text-[11px] font-bold text-[#fb4934] hover:underline"
                    >
                        Reset Run
                    </button>
                </div>
            </div>
        </div>
    );
}
