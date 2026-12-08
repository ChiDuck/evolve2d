import { manualGatherCiv } from '../actions/civ.js';
import { manualCollectMicro } from '../actions/micro.js';
import { state } from '../core/state.js';
import { confirmMadLaunch } from './modals/madModal.js';

export function renderActionButtons() {
    const box = document.getElementById('ui-action-buttons');
    const camCtrl = document.getElementById('ui-camera-controls');
    const hint = document.getElementById('ui-canvas-hint');

    if (state.phase === 1) {
        camCtrl.classList.add('hidden');
        camCtrl.classList.remove('flex');
        hint.textContent = 'Di chuột / Chạm hoặc WASD để bơi ăn RNA & DNA';
        box.innerHTML = `
            <button id="act-rna" class="game-btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5">
                🧬 Hấp thụ RNA
            </button>
            <button id="act-dna" class="game-btn-accent px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5">
                🧪 Tổng hợp DNA (2 RNA)
            </button>
        `;
        document.getElementById('act-rna').onclick = () => manualCollectMicro('rna');
        document.getElementById('act-dna').onclick = () => manualCollectMicro('dna');
    } else {
        camCtrl.classList.remove('hidden');
        camCtrl.classList.add('flex');
        hint.textContent = 'Kéo bản đồ để di chuyển · Chạm rừng/đá/làng để khai thác';
        box.innerHTML = `
            <button id="act-food" class="game-btn px-3 py-2 rounded-xl text-xs font-bold">🌾 Hái lượm</button>
            <button id="act-lumber" class="game-btn px-3 py-2 rounded-xl text-xs font-bold">🪵 Chặt gỗ</button>
            <button id="act-stone" class="game-btn px-3 py-2 rounded-xl text-xs font-bold">🪨 Đập đá</button>
            ${state.tech.mad ? `<button id="act-mad" class="game-btn-danger px-3 py-2 rounded-xl text-xs font-bold">☢️ Kích hoạt M.A.D.</button>` : ''}
        `;
        document.getElementById('act-food').onclick = () => manualGatherCiv('food');
        document.getElementById('act-lumber').onclick = () => manualGatherCiv('lumber');
        document.getElementById('act-stone').onclick = () => manualGatherCiv('stone');
        const madBtn = document.getElementById('act-mad');
        if (madBtn) madBtn.onclick = confirmMadLaunch;
    }
}
