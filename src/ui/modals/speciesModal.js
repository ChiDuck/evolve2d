import { transitionToCivilization } from '../../actions/species.js';
import { state } from '../../core/state.js';
import { SPECIES_LIST } from '../../data/species.js';
import { spendResources } from '../../systems/economy.js';
import { closeModal, openModal } from '../modal.js';

export function openSpeciesModal(cost) {
    const cardsHtml = Object.values(SPECIES_LIST).map(sp => `
        <button data-species="${sp.id}" class="species-pick-btn w-full text-left p-3 rounded-xl bg-[#1d2021] border-2 border-[#3c3836] hover:border-[#fabd2f] transition flex items-start gap-3">
            <div class="text-3xl">${sp.icon}</div>
            <div>
                <div class="font-bold text-[#fbf1c7]">${sp.name}</div>
                <div class="text-xs text-[#a89984] mt-0.5">${sp.desc}</div>
            </div>
        </button>
    `).join('');

    openModal(
        '🧠 Đánh Thức Tri Giác — Chọn Chủng Tộc',
        `<p class="text-xs text-[#a89984]">Sinh vật của bạn đã sẵn sàng bước lên đất liền và xây dựng nền văn minh 2D! Hãy chọn chủng tộc tiến hóa:</p>
         <div class="space-y-2 mt-2">${cardsHtml}</div>`,
        [{ label: 'Để sau', cls: 'game-btn', onClick: closeModal }]
    );

    document.querySelectorAll('.species-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const spId = btn.dataset.species;
            spendResources(cost);
            state.evo.sentience = 1;
            state.species = spId;
            transitionToCivilization();
            closeModal();
        });
    });
}
