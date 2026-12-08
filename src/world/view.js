// Canvas element, 2D context and logical viewport size (CSS pixels).
import { state } from '../core/state.js';
import { initWeatherDrops } from './civ/civWorld.js';
import { renderCanvas } from './renderer.js';

/** Bound lazily by initView() so this module can be imported without a DOM. */
export let canvas = null;
export let ctx = null;

/** Logical viewport: width, height and device pixel ratio. */
export const view = { w: 800, h: 500, dpr: 1 };

export function initView(canvasId = 'game-canvas') {
    canvas = document.getElementById(canvasId);
    ctx = canvas.getContext('2d');
}

export function resizeCanvas() {
    const wrapper = document.getElementById('canvas-wrapper');
    const rect = wrapper.getBoundingClientRect();
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.w = Math.max(280, Math.floor(rect.width));
    view.h = Math.max(240, Math.floor(rect.height));
    canvas.width = Math.floor(view.w * view.dpr);
    canvas.height = Math.floor(view.h * view.dpr);
    if (state.phase === 2) initWeatherDrops();
    renderCanvas();
}
