import { loc } from '../i18n/index.js';

export function LogPanel({ state }) {
    const lang = state.settings.lang;
    return (
        <div class="space-y-1.5 text-xs">
            {state.log.map((entry) => {
                const accent =
                    entry.type === 'milestone'
                        ? 'border-[#b8bb26] text-[#b8bb26]'
                        : entry.type === 'evo'
                            ? 'border-[#d3869b] text-[#d3869b]'
                            : 'border-[#3c3836] text-[#ebdbb2]';
                return (
                    <div
                        key={entry.id}
                        class={`bg-[#1d2021] border-l-2 ${accent} rounded-r-lg px-2.5 py-1.5`}
                    >
                        {loc(entry.key, entry.vars, lang)}
                    </div>
                );
            })}
        </div>
    );
}
