import { AudioFX } from '../audio/audioFx.js';
import { emit } from '../core/events.js';
import { saveGame } from '../core/save.js';
import { session } from '../core/session.js';
import { createFreshState, replaceState, state } from '../core/state.js';
import { recalculateEconomy } from '../systems/economy.js';
import { addLog } from '../systems/log.js';
import { showToast } from '../ui/toast.js';
import { civWorld } from '../world/civ/civWorld.js';
import { initMicroWorld } from '../world/micro/microWorld.js';

export function executeMadPrestige(gain) {
    AudioFX.playNuke();
    const overlay = document.getElementById('nuke-overlay');
    overlay.classList.remove('hidden');
    overlay.classList.add('nuke-flash');

    setTimeout(() => {
        const prestige = { plasmids: state.plasmids + gain, resets: state.resets + 1 };
        replaceState(createFreshState(prestige));
        civWorld.raiders = [];
        session.buildModeType = null;
        session.activeTab = 'main';
        initMicroWorld();
        recalculateEconomy();
        addLog(`☢️ Chu kỳ M.A.D. #${prestige.resets} hoàn tất! Nhận +${gain} Plasmids (+${prestige.plasmids * 3}% sản lượng).`, 'major');
        showToast(`🧬 Tái sinh với ${prestige.plasmids} Plasmids!`, '#d3869b');
        session.uiDirty = true;
        emit('ui:renderAll');
        saveGame(false);
    }, 600);

    setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('nuke-flash');
    }, 2600);
}
