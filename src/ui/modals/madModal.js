import { executeMadPrestige } from '../../actions/prestige.js';
import { state } from '../../core/state.js';
import { calculateMadPlasmids } from '../../systems/prestige.js';
import { closeModal, openModal } from '../modal.js';
import { showToast } from '../toast.js';

export function confirmMadLaunch() {
    const silos = state.buildings.missile_silo || 0;
    if (!state.tech.mad || silos < 2) {
        showToast('Cần nghiên cứu M.A.D. và xây ít nhất 2 Hầm Tên Lửa!', '#fb4934');
        return;
    }
    const gain = calculateMadPlasmids();
    openModal(
        '☢️ Kích Hoạt Hủy Diệt Đảm Bảo (M.A.D.)?',
        `<p>Bạn sắp phóng toàn bộ đầu đạn hạt nhân để hoàn tất chu kỳ tiến hóa!</p>
         <div class="p-3 rounded-xl bg-[#1d2021] border border-[#d3869b] text-center">
            <div class="text-xs text-[#a89984]">Phần thưởng Prestige nhận được:</div>
            <div class="text-2xl font-extrabold text-[#d3869b] mt-1">🧬 +${gain} Plasmids</div>
            <div class="text-xs text-[#8ec07c] mt-1">Tổng Plasmids mới: ${state.plasmids + gain} (+${((state.plasmids + gain) * 3)}% sản lượng vĩnh viễn!)</div>
         </div>
         <p class="text-xs text-[#a89984]">Thế giới sẽ quay lại Kỷ Nguyên Sinh Học để bạn tiến hóa mạnh mẽ hơn cùng chủng tộc mới.</p>`,
        [
            { label: 'Hủy bỏ', cls: 'game-btn', onClick: closeModal },
            { label: '🚀 PHÓNG TÊN LỬA!', cls: 'game-btn-danger', onClick: () => { closeModal(); executeMadPrestige(gain); } }
        ]
    );
}
