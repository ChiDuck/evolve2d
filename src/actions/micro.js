import { AudioFX } from '../audio/audioFx.js';
import { emit } from '../core/events.js';
import { session } from '../core/session.js';
import { state } from '../core/state.js';
import { EVOLUTION_UPGRADES } from '../data/evolution.js';
import { canAfford, getPlasmidBonus, recalculateEconomy, spendResources } from '../systems/economy.js';
import { addLog } from '../systems/log.js';
import { openSpeciesModal } from '../ui/modals/speciesModal.js';
import { showToast } from '../ui/toast.js';
import { addFloatingText, spawnBurst } from '../world/effects.js';
import { microWorld, syncMicroHelpers } from '../world/micro/microWorld.js';

export function manualCollectMicro(type) {
    AudioFX.init();
    const mult = (state.evo.eukaryotic ? 1.8 : 1.0) * (1 + (state.evo.mitochondria || 0) * 0.4) * getPlasmidBonus();
    const px = microWorld.player.x;
    const py = microWorld.player.y;

    if (type === 'rna') {
        const amt = 3 * mult;
        state.res.rna = Math.min(state.caps.rna, state.res.rna + amt);
        AudioFX.playPickup('E5');
        addFloatingText(px, py - 24, `+${amt.toFixed(1)} RNA`, '#b8bb26');
        spawnBurst(px, py, '#b8bb26', 6);
    } else {
        // Convert 2 RNA -> 2 DNA or synthesize directly
        if (state.res.rna >= 2) {
            const amt = 2.2 * mult;
            state.res.rna -= 2;
            state.res.dna = Math.min(state.caps.dna, state.res.dna + amt);
            AudioFX.playPickup('A5');
            addFloatingText(px, py - 24, `+${amt.toFixed(1)} DNA`, '#83a598');
            spawnBurst(px, py, '#83a598', 8);
        } else {
            showToast('Cần ít nhất 2 RNA để tổng hợp DNA!', '#fb4934');
        }
    }
}

export function buyEvolution(evoId) {
    const def = EVOLUTION_UPGRADES.find(e => e.id === evoId);
    if (!def) return;
    const lv = state.evo[evoId] || 0;
    if (lv >= def.maxLevel) return;
    const cost = def.cost(lv);
    if (!canAfford(cost)) return;

    if (evoId === 'sentience') {
        openSpeciesModal(cost);
        return;
    }

    spendResources(cost);
    state.evo[evoId] = lv + 1;
    AudioFX.playEvolve();
    spawnBurst(microWorld.player.x, microWorld.player.y, '#fabd2f', 22);
    addFloatingText(microWorld.player.x, microWorld.player.y - 36, `✨ ${def.name}!`, '#fabd2f');
    addLog(`Tiến hóa thành công: ${def.name} (Cấp ${state.evo[evoId]}).`, 'good');

    if (evoId === 'sexual_repro') syncMicroHelpers();
    recalculateEconomy();
    session.uiDirty = true;
    emit('ui:renderAll');
}
