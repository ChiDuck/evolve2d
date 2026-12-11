import { useEffect, useRef } from 'preact/hooks';
import { isPlanetary as isPlanetaryState } from '../core/state.js';
import { createPrehistoricDiorama } from '../world/prehistoric/diorama.js';
import { createPlanetaryDiorama } from '../world/planetary/diorama.js';
import { computeSettlementTier } from '../systems/planetaryBuildings.js';
import { getSeasonNameKey, getWeatherNameKey } from '../systems/seasons.js';
import { loc } from '../i18n/index.js';

export function DioramaCanvas({
    state,
    getState,
    mode,
    lang,
    onGatherRna,
    onFormDna,
    onGatherResource,
    onInspectEvent,
}) {
    const canvasRef = useRef(null);
    const dioramaRef = useRef(null);
    const isPlanetary = isPlanetaryState(state);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || typeof window === 'undefined') return;
        const diorama = isPlanetary
            ? createPlanetaryDiorama(canvas, {
                  getState,
                  onGatherResource,
                  onInspectEvent,
              })
            : createPrehistoricDiorama(canvas, {
                  getState,
                  onGatherRna,
                  onFormDna,
              });
        dioramaRef.current = diorama;
        diorama.start();

        let ro = null;
        if (typeof ResizeObserver !== 'undefined') {
            ro = new ResizeObserver(() => diorama.resize());
            ro.observe(canvas);
        }
        return () => {
            if (ro) ro.disconnect();
            diorama.destroy();
            dioramaRef.current = null;
        };
    }, [isPlanetary]);

    useEffect(() => {
        if (dioramaRef.current) {
            requestAnimationFrame(() => dioramaRef.current && dioramaRef.current.resize());
        }
    }, [mode]);

    const heightClass =
        mode === 'strip'
            ? 'h-[120px]'
            : mode === 'expanded'
                ? 'h-[62vh] min-h-[360px]'
                : 'h-[44vh] lg:h-[66vh] min-h-[280px]';

    const anatomyChips = !isPlanetary
        ? [
              ['Mem', state?.evolution?.membrane?.count || 0, '#83a598'],
              ['Org', state?.evolution?.organelles?.count || 0, '#8ec07c'],
              ['Nuc', state?.evolution?.nucleus?.count || 0, '#d3869b'],
              ['Mito', state?.evolution?.mitochondria?.count || 0, '#fe8019'],
          ].filter(([, count]) => count > 0)
        : [];

    const tier = isPlanetary ? computeSettlementTier(state) : null;
    const calendar = state?.city?.calendar;

    return (
        <div
            class={`relative w-full ${heightClass} rounded-2xl overflow-hidden border-2 border-[#3c3836] bg-[#0d1011] shadow-2xl transition-[height] duration-200`}
        >
            <canvas ref={canvasRef} id="game-canvas" />

            {!isPlanetary && anatomyChips.length > 0 && (
                <div class="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                    {anatomyChips.map(([label, count, color]) => (
                        <span
                            key={label}
                            class="bg-[#1d2021]/80 backdrop-blur-sm border border-[#3c3836] rounded-lg px-2 py-0.5 text-[10px] font-mono-num font-bold flex items-center gap-1"
                            style={{ color }}
                        >
                            <span>{label}</span>
                            <span class="text-[#fbf1c7]">{count}</span>
                        </span>
                    ))}
                </div>
            )}

            {isPlanetary && tier && (
                <div class="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                    <span class="bg-[#1d2021]/85 backdrop-blur-sm border border-[#3c3836] rounded-lg px-2 py-0.5 text-[10px] font-mono-num font-bold text-[#fabd2f]">
                        {loc(tier.nameKey, null, lang)}
                    </span>
                    {calendar && (
                        <span class="bg-[#1d2021]/80 backdrop-blur-sm border border-[#3c3836] rounded-lg px-2 py-0.5 text-[10px] font-mono-num text-[#ebdbb2]">
                            {loc(getSeasonNameKey(calendar.season ?? 0), null, lang)} ·{' '}
                            {loc(getWeatherNameKey(calendar), null, lang)}
                        </span>
                    )}
                </div>
            )}

            {mode !== 'strip' && (
                <>
                    <div class="pointer-events-none hidden sm:block absolute bottom-2.5 left-2.5 bg-[#1d2021]/75 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] font-mono-num text-[#a89984] border border-[#3c3836]">
                        {loc(
                            isPlanetary ? 'ui_planetary_shortcuts_hint' : 'ui_shortcuts_hint',
                            null,
                            lang
                        )}
                    </div>
                    <div class="pointer-events-none absolute bottom-2.5 right-2.5 bg-[#1d2021]/80 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[11px] text-[#a89984] border border-[#3c3836]">
                        {loc(
                            isPlanetary ? 'ui_planetary_diorama_hint' : 'ui_diorama_hint',
                            null,
                            lang
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
