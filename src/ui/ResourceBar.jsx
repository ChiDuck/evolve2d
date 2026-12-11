import { loc } from '../i18n/index.js';
import { CRAFTED_RESOURCES, RAW_RESOURCES } from '../data/resources.js';
import { getResourceDisplayNameKey } from '../systems/traits.js';

function formatNum(v) {
    if (Math.abs(v) >= 1000) return v.toFixed(0);
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function formatRate(v) {
    if (!v || Math.abs(v) < 0.005) return '+0/s';
    const sign = v > 0 ? '+' : '';
    return `${sign}${v.toFixed(2)}/s`;
}

function ResourcePill({ id, icon, label, color, res, isCrafted, lang, onCraftResource }) {
    const hasCap = res.max > 0;
    const pct = hasCap ? Math.min(100, (res.amount / res.max) * 100) : 0;
    const isFull = hasCap && res.amount >= res.max - 0.01;
    const rateColor =
        res.diff > 0
            ? 'text-[#b8bb26]'
            : res.diff < 0
                ? 'text-[#fb4934]'
                : 'text-[#a89984]';

    return (
        <div
            class={`min-w-[190px] bg-[#282828] border rounded-xl px-2.5 py-1.5 flex flex-col gap-1 transition-colors ${
                isFull ? 'border-[#fabd2f]/70 shadow-[0_0_12px_rgba(250,189,47,0.12)]' : 'border-[#3c3836]'
            }`}
        >
            <div class="flex items-center justify-between gap-2 text-xs font-mono-num">
                <span class="font-bold flex items-center gap-1" style={{ color }}>
                    <span class="text-[11px]">{icon}</span>
                    {label}
                </span>
                <span class="text-[#fbf1c7] flex items-center gap-1">
                    <span>
                        {formatNum(Math.floor(res.amount || 0))}
                        {hasCap ? ` / ${formatNum(res.max)}` : ''}
                    </span>
                    {isFull && (
                        <span class="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-[#fabd2f]/20 text-[#fabd2f] border border-[#fabd2f]/40">
                            {loc('ui_cap_max', null, lang)}
                        </span>
                    )}
                </span>
                <span class={`text-[11px] font-semibold ${rateColor}`}>
                    {formatRate(res.diff)}
                </span>
                {isCrafted && (
                    <button
                        type="button"
                        onClick={() => onCraftResource?.(id, 1)}
                        class="game-btn px-1.5 py-0.5 rounded text-[10px] font-bold text-[#fabd2f]"
                        title={`+1 ${label}`}
                    >
                        +1
                    </button>
                )}
            </div>
            {hasCap && (
                <div class="h-1.5 w-full rounded-full bg-[#141617] overflow-hidden">
                    <div
                        class="h-full rounded-full transition-[width] duration-150"
                        style={{
                            width: `${pct}%`,
                            backgroundColor: isFull ? '#fabd2f' : color,
                        }}
                    />
                </div>
            )}
        </div>
    );
}

export function ResourceBar({ state, onCraftResource }) {
    const lang = state.settings?.lang || 'en';
    const species = state.race?.species || 'protoplasm';
    const isPrehistoric = species === 'protoplasm';

    if (isPrehistoric) {
        const entries = [
            { id: 'RNA', icon: '🧬', nameKey: 'resource_RNA_name', color: '#8ec07c', res: state.resource?.RNA },
            { id: 'DNA', icon: '🧪', nameKey: 'resource_DNA_name', color: '#d3869b', res: state.resource?.DNA },
        ].filter((e) => e.res && e.res.display);

        return (
            <section class="bg-[#1d2021]/95 border-b border-[#3c3836] px-3 py-2">
                <div class="max-w-[1600px] mx-auto flex flex-wrap items-center gap-2.5">
                    <span class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                        {loc('ui_resources', null, lang)}
                    </span>
                    {entries.map(({ id, icon, nameKey, color, res }) => (
                        <ResourcePill
                            key={id}
                            id={id}
                            icon={icon}
                            label={loc(nameKey, null, lang)}
                            color={color}
                            res={res}
                            isCrafted={false}
                            lang={lang}
                        />
                    ))}
                </div>
            </section>
        );
    }

    const popRes = state.resource?.[species] || { amount: 0, max: 0, diff: 0 };
    const rawEntries = RAW_RESOURCES.filter((def) => state.resource?.[def.id]?.display);
    const craftedEntries = CRAFTED_RESOURCES.filter((def) => state.resource?.[def.id]?.display);

    return (
        <section class="bg-[#1d2021]/95 border-b border-[#3c3836] px-3 py-2">
            <div class="max-w-[1600px] mx-auto flex flex-col gap-2">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                        {loc('ui_raw_resources', null, lang)}
                    </span>
                    <ResourcePill
                        id={species}
                        icon="👥"
                        label={loc('citizen', null, lang)}
                        color="#83a598"
                        res={popRes}
                        isCrafted={false}
                        lang={lang}
                    />
                    {rawEntries.map((def) => (
                        <ResourcePill
                            key={def.id}
                            id={def.id}
                            icon={def.icon}
                            label={loc(getResourceDisplayNameKey(state, def.id), null, lang)}
                            color={def.color}
                            res={state.resource[def.id]}
                            isCrafted={false}
                            lang={lang}
                        />
                    ))}
                </div>

                {craftedEntries.length > 0 && (
                    <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-[#3c3836]/60">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-[#a89984]">
                            {loc('ui_crafted_materials', null, lang)}
                        </span>
                        {craftedEntries.map((def) => (
                            <ResourcePill
                                key={def.id}
                                id={def.id}
                                icon={def.icon}
                                label={loc(getResourceDisplayNameKey(state, def.id), null, lang)}
                                color={def.color}
                                res={state.resource[def.id]}
                                isCrafted={true}
                                lang={lang}
                                onCraftResource={onCraftResource}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
