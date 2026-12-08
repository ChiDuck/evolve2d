import { state } from '../core/state.js';
import { renderCivWorld } from './civ/renderCiv.js';
import { drawFloatingTexts, drawParticles } from './effects.js';
import { renderMicroWorld } from './micro/renderMicro.js';
import { ctx, view } from './view.js';

// -------------------- RENDERERS --------------------
export function renderCanvas() {
    ctx.save();
    ctx.scale(view.dpr, view.dpr);

    if (state.phase === 1) renderMicroWorld();
    else renderCivWorld();

    // Screen-space particles & texts (Phase 1)
    if (state.phase === 1) {
        drawParticles(false);
        drawFloatingTexts(false);
    }

    ctx.restore();
}
