import { loc } from '../i18n/index.js';

function formatNum(v) {
    if (Math.abs(v) >= 1000) return v.toFixed(0);
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function formatRate(v) {
    if (!v || Math.abs(v) < 0.005) return '+0/s';
    const sign = v > 0 ? '+' : '';
    return `${sign}${v.toFixed(2)}/s`;
}

export function ResourceBar({ state }) {
    const lang = state.settings.lang;
    const entries = [
        { id: 'RNA', nameKey: 'resource_RNA_name', color: '#8ec07c', res: state.resource.RNA },
        { id: 'DNA', nameKey: 'resource_DNA_name', color: '#d3869b', res: state.resource.DNA },
    ].filter((e) => e.res && e.res.display);

    return (
        <section class="bg-[#1d2021] border-b border-[#3c3836] px-3 py-2">
            <div class="max-w-[1600px] mx-auto flex flex-wrap items-center gap-2.5">
                <span class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                    {loc('ui_resources', null, lang)}
                </span>
                {entries.map(({ id, nameKey, color, res }) => {
                    const pct = res.max > 0 ? Math.min(100, (res.amount / res.max) * 100) : 0;
                    const rateColor = res.diff > 0 ? 'text-[#b8bb26]' : res.diff < 0 ? 'text-[#fb4934]' : 'text-[#a89984]';
                    return (
                        <div
                            key={id}
                            class="min-w-[180px] bg-[#282828] border border-[#3c3836] rounded-xl px-3 py-1.5 flex flex-col gap-1"
                        >
                            <div class="flex items-center justify-between gap-3 text-xs font-mono-num">
                                <span class="font-bold" style={{ color }}>
                                    {loc(nameKey, null, lang)}
                                </span>
                                <span class="text-[#fbf1c7]">
                                    {formatNum(Math.floor(res.amount))} / {formatNum(res.max)}
                                </span>
                                <span class={`text-[11px] ${rateColor}`}>{formatRate(res.diff)}</span>
                            </div>
                            <div class="h-1.5 w-full rounded-full bg-[#141617] overflow-hidden">
                                <div
                                    class="h-full rounded-full transition-[width] duration-150"
                                    style={{ width: `${pct}%`, backgroundColor: color }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
