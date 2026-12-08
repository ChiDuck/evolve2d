import { state } from '../core/state.js';
import { SEASONS, WEATHERS } from '../data/calendar.js';
import { RESOURCES_META } from '../data/resources.js';
import { SPECIES_LIST } from '../data/species.js';
import { fmtNum } from './format.js';

export function renderTopAndResources() {
    // Header badges
    const eraLabel = state.phase === 1
        ? 'Nguyên Sinh'
        : (state.tech.nuclear ? 'Nguyên Tử' : state.tech.electricity ? 'Công Nghiệp' : state.tech.mining ? 'Đồ Đồng & Sắt' : 'Bộ Lạc');
    document.getElementById('ui-era-badge').textContent = eraLabel;
    document.getElementById('ui-species-badge').textContent = state.species ? SPECIES_LIST[state.species].name : 'Nguyên sinh chất';
    document.getElementById('ui-calendar').textContent = `Năm ${state.year} · Ngày ${state.day} · ${SEASONS[state.seasonIdx]}`;
    document.getElementById('ui-weather').textContent = WEATHERS[state.weatherIdx].name;
    document.getElementById('ui-plasmids').textContent = state.plasmids;
    document.getElementById('btn-speed').textContent = `⏩ ${state.speed}x`;

    const civStatsEl = document.getElementById('ui-civ-stats');
    if (state.phase === 2) {
        civStatsEl.classList.remove('hidden');
        civStatsEl.classList.add('flex');
        document.getElementById('ui-morale').textContent = `${state.morale}%`;
        document.getElementById('ui-power').textContent = `${state.powerNet >= 0 ? '+' : ''}${state.powerNet} MW`;
        document.getElementById('ui-power').className = state.powerNet < 0 ? 'text-[#fb4934] font-bold' : '';
        document.getElementById('ui-pop').textContent = `${state.population}/${state.maxPop}`;
    } else {
        civStatsEl.classList.add('hidden');
        civStatsEl.classList.remove('flex');
    }

    // Objective text
    const objEl = document.getElementById('ui-objective-text');
    if (state.phase === 1) {
        if (!state.evo.membrane) objEl.textContent = 'Di chuyển tế bào thu thập RNA & nâng cấp Màng Tế Bào!';
        else if (!state.evo.nucleus) objEl.textContent = 'Nâng cấp Bào Quan & Nhân Tế Bào để tự động sinh RNA/DNA.';
        else if (!state.evo.multicellular) objEl.textContent = 'Tiến hóa lên Nhân Thực, Ty Thể & Sinh Sản Hữu Tính để tạo đội tế bào con!';
        else objEl.textContent = 'Đánh thức Tri Giác (Sentience) để lên đất liền lập nên Văn Minh 2D!';
    } else {
        if (!state.tech.writing) objEl.textContent = 'Chạm rừng/đá trên bản đồ để thu thập, xây Nhà & nghiên cứu Chữ Viết!';
        else if (!state.tech.electricity) objEl.textContent = 'Xây Thư Viện, Hầm Mỏ, Lò Luyện Kim và tiến tới Điện Năng!';
        else if (!state.tech.mad) objEl.textContent = 'Khai thác Uranium, xây 2 Hầm Tên Lửa & nghiên cứu M.A.D. để Prestige!';
        else objEl.textContent = 'Bạn đã mở khóa M.A.D.! Xây 2 Hầm Tên Lửa và kích hoạt để nhận Plasmids vĩnh viễn!';
    }

    // Resource strip
    const strip = document.getElementById('ui-resource-strip');
    const visibleKeys = state.phase === 1
        ? ['rna', 'dna']
        : ['food', 'lumber', 'stone', 'money', 'knowledge',
           ...(state.tech.mining ? ['copper', 'iron'] : []),
           ...(state.tech.smelting ? ['cement', 'steel'] : []),
           ...(state.tech.nuclear ? ['uranium'] : []),
           ...(state.tech.crafting ? ['plywood', 'brick', 'wrought'] : [])];

    strip.innerHTML = visibleKeys.map(k => {
        const m = RESOURCES_META[k];
        const val = state.res[k] || 0;
        const cap = state.caps[k];
        const rate = state.rates[k] || 0;
        const rateColor = rate > 0 ? 'text-[#b8bb26]' : (rate < 0 ? 'text-[#fb4934]' : 'text-[#928374]');
        const rateStr = rate !== 0 ? `${rate > 0 ? '+' : ''}${rate.toFixed(1)}/s` : '';
        return `
            <div class="shrink-0 bg-[#282828] border border-[#3c3836] rounded-xl px-2.5 py-1 flex items-center gap-2">
                <span class="text-sm">${m.icon}</span>
                <div class="leading-tight">
                    <div class="text-[10px] text-[#a89984] font-semibold">${m.name}</div>
                    <div class="font-mono-num text-xs font-bold flex items-center gap-1.5">
                        <span style="color:${m.color}">${fmtNum(val)}${cap ? `<span class="text-[#7c6f64] font-normal">/${fmtNum(cap)}</span>` : ''}</span>
                        ${rateStr ? `<span class="text-[10px] ${rateColor}">${rateStr}</span>` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}
