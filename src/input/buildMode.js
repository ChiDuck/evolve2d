import { session } from '../core/session.js';
import { BUILDINGS_DEF } from '../data/buildings.js';

export function setBuildMode(typeId) {
    session.buildModeType = typeId;
    const banner = document.getElementById('ui-build-banner');
    if (typeId) {
        const def = BUILDINGS_DEF.find(b => b.id === typeId);
        document.getElementById('ui-build-label').textContent = `Chạm ô đất trên bản đồ để đặt ${def.icon} ${def.name}`;
        banner.classList.remove('hidden');
    } else {
        banner.classList.add('hidden');
    }
}
