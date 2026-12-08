import { clearSave } from '../../core/save.js';
import { session } from '../../core/session.js';
import { createFreshState, replaceState, state } from '../../core/state.js';
import { recalculateEconomy } from '../../systems/economy.js';
import { closeModal, openModal } from '../modal.js';
import { switchTab } from '../tabs.js';
import { showToast } from '../toast.js';
import { civWorld } from '../../world/civ/civWorld.js';
import { initMicroWorld } from '../../world/micro/microWorld.js';

export function openSettingsModal() {
    openModal(
        '⚙️ Tùy chọn & Hướng dẫn Evolve 2D',
        `<div class="space-y-2 text-xs text-[#d5c4a1]">
            <p><strong class="text-[#b8bb26]">Giai đoạn 1 — Kỷ Nguyên Sinh Học:</strong> Điều khiển tế bào nguyên sinh bằng chuột/chạm hoặc phím WASD để hấp thụ RNA & DNA. Tiến hóa Màng, Bào Quan, Nhân, Ty Thể và đánh thức Tri Giác.</p>
            <p><strong class="text-[#fabd2f]">Giai đoạn 2 — Kỷ Nguyên Văn Minh:</strong> Xây dựng làng mạc 2D trên bản đồ, phân công dân cư, nghiên cứu từ Nông Nghiệp tới Hạt Nhân & kích hoạt <strong>M.A.D.</strong> để nhận Plasmids tăng sức mạnh vĩnh viễn!</p>
            <div class="p-2.5 rounded-xl bg-[#1d2021] border border-[#3c3836] flex justify-between items-center mt-2">
                <span>Số lần Prestige M.A.D.: <strong class="text-[#d3869b]">${state.resets}</strong></span>
                <span>Plasmids: <strong class="text-[#d3869b]">🧬 ${state.plasmids} (+${state.plasmids * 3}%)</strong></span>
            </div>
         </div>`,
        [
            { label: 'Đóng', cls: 'game-btn', onClick: closeModal },
            {
                label: '🗑️ Xóa dữ liệu (Hard Reset)',
                cls: 'game-btn-danger',
                onClick: () => {
                    clearSave();
                    replaceState(createFreshState());
                    civWorld.raiders = [];
                    session.buildModeType = null;
                    initMicroWorld();
                    recalculateEconomy();
                    switchTab('main');
                    closeModal();
                    showToast('Đã khởi động lại từ đầu!', '#fb4934');
                }
            }
        ]
    );
}
