import { useEffect, useRef } from 'preact/hooks';
import { createPrehistoricDiorama } from '../world/prehistoric/diorama.js';
import { loc } from '../i18n/index.js';

export function DioramaCanvas({ getState, mode, lang, onGatherRna, onFormDna }) {
    const canvasRef = useRef(null);
    const dioramaRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || typeof window === 'undefined') return;
        const diorama = createPrehistoricDiorama(canvas, {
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
    }, []);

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

    return (
        <div
            class={`relative w-full ${heightClass} rounded-2xl overflow-hidden border-2 border-[#3c3836] bg-[#141617] shadow-2xl transition-[height] duration-200`}
        >
            <canvas ref={canvasRef} id="game-canvas" />
            {mode !== 'strip' && (
                <div class="pointer-events-none absolute bottom-2.5 right-2.5 bg-[#1d2021]/80 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[11px] text-[#a89984] border border-[#3c3836]">
                    {loc('ui_diorama_hint', null, lang)}
                </div>
            )}
        </div>
    );
}
