import { state } from '../core/state.js';
import { RESOURCES_META } from '../data/resources.js';

export function fmtNum(n) {
    if (n === undefined || isNaN(n)) return '0';
    if (Math.abs(n) >= 10000) return (n / 1000).toFixed(1) + 'k';
    if (Math.abs(n) >= 100) return Math.floor(n).toString();
    return (Math.round(n * 10) / 10).toString();
}

export function formatCostBadges(costObj) {
    return Object.entries(costObj).map(([k, v]) => {
        const meta = RESOURCES_META[k] || { name: k, icon: '' };
        const has = (state.res[k] || 0) >= v;
        const cls = has ? 'text-[#b8bb26] bg-[#1d2021]' : 'text-[#fb4934] bg-[#1d2021]';
        return `<span class="${cls} px-1.5 py-0.5 rounded font-mono-num text-[11px] border border-[#3c3836]">${meta.icon} ${fmtNum(v)}</span>`;
    }).join(' ');
}
