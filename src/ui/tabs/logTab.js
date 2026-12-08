import { state } from '../../core/state.js';

export function renderLogTab() {
    const list = document.getElementById('ui-log-list');
    const colorMap = {
        info: 'text-[#ebdbb2] border-[#3c3836]',
        good: 'text-[#b8bb26] border-[#689d6a]/50',
        major: 'text-[#fabd2f] border-[#fabd2f]/60 font-bold',
        danger: 'text-[#fb4934] border-[#fb4934]/60'
    };
    list.innerHTML = state.logs.map(l => `
        <div class="p-2 rounded-lg bg-[#1d2021] border ${colorMap[l.type] || colorMap.info}">
            <span class="font-mono-num text-[10px] text-[#928374] mr-1.5">[${l.time}]</span>
            <span>${l.text}</span>
        </div>
    `).join('');
}
