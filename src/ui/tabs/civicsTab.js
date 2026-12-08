import { adjustJob, craftItem } from '../../actions/civ.js';
import { state } from '../../core/state.js';
import { JOBS_DEF } from '../../data/jobs.js';
import { CRAFT_RECIPES } from '../../data/recipes.js';
import { canAfford, recalculateEconomy } from '../../systems/economy.js';
import { fmtNum, formatCostBadges } from '../format.js';
import { renderTopAndResources } from '../hud.js';

export function renderCivicsTab() {
    const el = document.getElementById('tab-civics');
    if (state.phase !== 2) return;

    const assigned = Object.values(state.jobs).reduce((a, b) => a + b, 0);
    const idle = Math.max(0, Math.floor(state.population) - assigned);

    let html = `
        <!-- Population & Idle Summary -->
        <div class="p-3 rounded-xl bg-[#1d2021] border border-[#3c3836] flex items-center justify-between">
            <div>
                <div class="text-xs font-bold text-[#fbf1c7]">Dân cư nhàn rỗi</div>
                <div class="text-[11px] text-[#a89984]">Phân công để thấy dân đi làm trên bản đồ 2D</div>
            </div>
            <div class="font-mono-num text-lg font-extrabold text-[#b8bb26]">${idle} <span class="text-xs text-[#a89984]">/ ${state.population}</span></div>
        </div>

        <!-- Jobs List -->
        <div class="space-y-1.5">
            ${JOBS_DEF.filter(j => j.unlock(state)).map(j => {
                const cnt = state.jobs[j.id] || 0;
                const maxNote = j.id === 'soldier' ? ` / ${(state.buildings.barracks || 0) * 3}` : '';
                return `
                    <div class="p-2.5 rounded-xl bg-[#1d2021] border border-[#3c3836] flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-lg">${j.icon}</span>
                            <div>
                                <div class="text-xs font-bold text-[#fbf1c7]">${j.name}</div>
                                <div class="text-[10px] text-[#a89984]">${j.desc}</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button data-job-dec="${j.id}" ${cnt <= 0 ? 'disabled' : ''} class="game-btn w-7 h-7 rounded-lg font-bold text-sm">−</button>
                            <span class="font-mono-num text-xs font-bold w-10 text-center">${cnt}${maxNote}</span>
                            <button data-job-inc="${j.id}" ${idle <= 0 ? 'disabled' : ''} class="game-btn w-7 h-7 rounded-lg font-bold text-sm">+</button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;

    // Tax Control
    if (state.tech.currency) {
        html += `
            <div class="p-3 rounded-xl bg-[#1d2021] border border-[#3c3836] space-y-2">
                <div class="flex items-center justify-between text-xs font-bold">
                    <span>🪙 Thuế suất (Tax Rate)</span>
                    <span class="font-mono-num text-[#fabd2f]">${state.taxRate}%</span>
                </div>
                <input id="tax-slider" type="range" min="0" max="40" step="5" value="${state.taxRate}" class="w-full accent-[#fabd2f]">
                <div class="flex justify-between text-[10px] text-[#a89984]">
                    <span>0% (Tinh thần cao)</span>
                    <span>Thu nhập: +$${fmtNum(state.rates.money || 0)}/s</span>
                    <span>40% (Nhiều $)</span>
                </div>
            </div>
        `;
    }

    // Crafting Bench
    if (state.tech.crafting) {
        html += `
            <div class="space-y-1.5">
                <div class="text-xs font-bold text-[#fabd2f] pt-1">🔨 Xưởng Chế Tác (Crafting)</div>
                ${CRAFT_RECIPES.map(r => {
                    const afford1 = canAfford(r.cost);
                    return `
                        <div class="p-2.5 rounded-xl bg-[#1d2021] border border-[#3c3836] flex items-center justify-between gap-2">
                            <div>
                                <div class="text-xs font-bold text-[#fbf1c7]">${r.icon} ${r.name} <span class="font-mono-num text-[#d79921]">(${fmtNum(state.res[r.id] || 0)})</span></div>
                                <div class="mt-1 flex flex-wrap gap-1">${formatCostBadges(r.cost)}</div>
                            </div>
                            <div class="flex gap-1">
                                <button data-craft="${r.id}" data-amt="1" ${afford1 ? '' : 'disabled'} class="game-btn-accent px-2.5 py-1.5 rounded-lg text-xs">+1</button>
                                <button data-craft="${r.id}" data-amt="5" class="game-btn px-2 py-1.5 rounded-lg text-xs">+5</button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    el.innerHTML = html;

    el.querySelectorAll('[data-job-inc]').forEach(b => b.onclick = () => adjustJob(b.dataset.jobInc, 1));
    el.querySelectorAll('[data-job-dec]').forEach(b => b.onclick = () => adjustJob(b.dataset.jobDec, -1));
    el.querySelectorAll('[data-craft]').forEach(b => b.onclick = () => craftItem(b.dataset.craft, parseInt(b.dataset.amt, 10)));
    const taxSlider = document.getElementById('tax-slider');
    if (taxSlider) {
        taxSlider.oninput = (e) => {
            state.taxRate = parseInt(e.target.value, 10);
            recalculateEconomy();
            renderCivicsTab();
            renderTopAndResources();
        };
    }
}
