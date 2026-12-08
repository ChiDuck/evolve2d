import { placeBuildingOnMap } from '../../actions/civ.js';
import { buyEvolution } from '../../actions/micro.js';
import { state } from '../../core/state.js';
import { BUILDINGS_DEF } from '../../data/buildings.js';
import { EVOLUTION_UPGRADES } from '../../data/evolution.js';
import { setBuildMode } from '../../input/buildMode.js';
import { canAfford, getBuildingCost } from '../../systems/economy.js';
import { formatCostBadges } from '../format.js';

export function renderMainTab() {
    const el = document.getElementById('tab-main');
    const tabLabel = document.getElementById('tab-main-label');
    const tabCivics = document.getElementById('tab-btn-civics');
    const tabRes = document.getElementById('tab-btn-research');

    if (state.phase === 1) {
        tabLabel.textContent = 'Tiến hóa';
        tabCivics.classList.add('hidden');
        tabRes.classList.add('hidden');

        el.innerHTML = EVOLUTION_UPGRADES.filter(u => u.requires(state)).map(u => {
            const lv = state.evo[u.id] || 0;
            const maxed = lv >= u.maxLevel;
            const cost = maxed ? {} : u.cost(lv);
            const afford = !maxed && canAfford(cost);
            return `
                <div class="p-3 rounded-xl bg-[#1d2021] border ${afford ? 'pulse-ready' : 'border-[#3c3836]'} transition">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-xl">${u.icon}</span>
                            <div>
                                <div class="text-sm font-bold text-[#fbf1c7]">${u.name}</div>
                                <div class="text-[11px] text-[#a89984]">Cấp ${lv} / ${u.maxLevel}</div>
                            </div>
                        </div>
                        ${maxed
                            ? `<span class="text-xs font-bold text-[#b8bb26] px-2 py-1 rounded-lg bg-[#282828]">✓ Đã đạt</span>`
                            : `<button data-evo="${u.id}" ${afford ? '' : 'disabled'} class="buy-evo-btn ${u.id === 'sentience' ? 'game-btn-accent' : 'game-btn-primary'} px-3 py-1.5 rounded-xl text-xs">Tiến hóa</button>`
                        }
                    </div>
                    <p class="text-xs text-[#d5c4a1] mt-1.5">${u.desc}</p>
                    ${!maxed ? `<div class="mt-2 flex flex-wrap gap-1.5">${formatCostBadges(cost)}</div>` : ''}
                </div>
            `;
        }).join('');

        el.querySelectorAll('.buy-evo-btn').forEach(btn => {
            btn.onclick = () => buyEvolution(btn.dataset.evo);
        });
    } else {
        tabLabel.textContent = 'Xây dựng';
        tabCivics.classList.remove('hidden');
        tabRes.classList.remove('hidden');

        el.innerHTML = `
            <div class="text-[11px] text-[#a89984] bg-[#1d2021] p-2 rounded-xl border border-[#3c3836]">
                💡 Nhấn <strong class="text-[#b8bb26]">Xây nhanh</strong> để đặt tự động, hoặc <strong class="text-[#fe8019]">Đặt lên bản đồ</strong> để tự chọn vị trí 2D!
            </div>
        ` + BUILDINGS_DEF.filter(b => b.unlock(state)).map(b => {
            const count = state.buildings[b.id] || 0;
            const maxed = b.maxCount && count >= b.maxCount;
            const cost = getBuildingCost(b);
            const afford = !maxed && canAfford(cost);
            return `
                <div class="p-3 rounded-xl bg-[#1d2021] border ${afford ? 'border-[#689d6a]' : 'border-[#3c3836]'}">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-xl">${b.icon}</span>
                            <div>
                                <div class="text-sm font-bold text-[#fbf1c7]">${b.name} <span class="font-mono-num text-xs text-[#fabd2f]">x${count}</span></div>
                                ${b.powerUse ? `<div class="text-[10px] text-[#83a598]">⚡ Tiêu thụ ${b.powerUse} MW</div>` : ''}
                            </div>
                        </div>
                        ${maxed
                            ? `<span class="text-xs font-bold text-[#b8bb26]">Tối đa</span>`
                            : `<div class="flex gap-1.5">
                                <button data-build-auto="${b.id}" ${afford ? '' : 'disabled'} class="game-btn-primary px-2.5 py-1.5 rounded-lg text-[11px]">Xây nhanh</button>
                                <button data-build-place="${b.id}" ${afford ? '' : 'disabled'} class="game-btn px-2 py-1.5 rounded-lg text-[11px]" title="Chọn vị trí trên bản đồ 2D">📍</button>
                               </div>`
                        }
                    </div>
                    <p class="text-xs text-[#a89984] mt-1">${b.desc}</p>
                    ${!maxed ? `<div class="mt-2 flex flex-wrap gap-1.5">${formatCostBadges(cost)}</div>` : ''}
                </div>
            `;
        }).join('');

        el.querySelectorAll('[data-build-auto]').forEach(btn => {
            btn.onclick = () => placeBuildingOnMap(btn.dataset.buildAuto);
        });
        el.querySelectorAll('[data-build-place]').forEach(btn => {
            btn.onclick = () => setBuildMode(btn.dataset.buildPlace);
        });
    }
}
