import { buyResearch } from '../../actions/civ.js';
import { state } from '../../core/state.js';
import { RESEARCH_DEF } from '../../data/research.js';
import { canAfford } from '../../systems/economy.js';
import { formatCostBadges } from '../format.js';

export function renderResearchTab() {
    const el = document.getElementById('tab-research');
    if (state.phase !== 2) return;

    const available = RESEARCH_DEF.filter(t => !state.tech[t.id] && t.req(state));
    const completed = RESEARCH_DEF.filter(t => state.tech[t.id]);

    let html = '';
    if (available.length === 0) {
        html += `<div class="p-4 text-center text-xs text-[#b8bb26] bg-[#1d2021] rounded-xl border border-[#3c3836]">🎉 Bạn đã hoàn thành tất cả nghiên cứu hiện có!</div>`;
    } else {
        html += available.map(t => {
            const afford = canAfford(t.cost);
            return `
                <div class="p-3 rounded-xl bg-[#1d2021] border ${afford ? 'pulse-ready' : 'border-[#3c3836]'}">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-xl">${t.icon}</span>
                            <div class="text-sm font-bold text-[#fbf1c7]">${t.name}</div>
                        </div>
                        <button data-tech="${t.id}" ${afford ? '' : 'disabled'} class="game-btn-primary px-3 py-1.5 rounded-xl text-xs">Nghiên cứu</button>
                    </div>
                    <p class="text-xs text-[#a89984] mt-1">${t.desc}</p>
                    <div class="mt-2 flex flex-wrap gap-1.5">${formatCostBadges(t.cost)}</div>
                </div>
            `;
        }).join('');
    }

    if (completed.length > 0) {
        html += `
            <div class="pt-2">
                <div class="text-[11px] font-bold text-[#a89984] mb-1.5">Đã hoàn thành (${completed.length}/${RESEARCH_DEF.length})</div>
                <div class="flex flex-wrap gap-1.5">
                    ${completed.map(t => `<span class="text-[11px] px-2 py-1 rounded-lg bg-[#1d2021] border border-[#504945] text-[#8ec07c]">${t.icon} ${t.name.split(' (')[0]}</span>`).join('')}
                </div>
            </div>
        `;
    }

    el.innerHTML = html;
    el.querySelectorAll('[data-tech]').forEach(btn => {
        btn.onclick = () => buyResearch(btn.dataset.tech);
    });
}
