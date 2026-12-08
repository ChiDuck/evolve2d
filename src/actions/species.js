import { placeBuildingOnMap } from './civ.js';
import { AudioFX } from '../audio/audioFx.js';
import { MAP_COLS, MAP_ROWS } from '../config/constants.js';
import { emit } from '../core/events.js';
import { saveGame } from '../core/save.js';
import { session } from '../core/session.js';
import { state } from '../core/state.js';
import { SPECIES_LIST } from '../data/species.js';
import { recalculateEconomy } from '../systems/economy.js';
import { addLog } from '../systems/log.js';
import { showToast } from '../ui/toast.js';
import { generateCivMap, initWeatherDrops, syncCivCitizens } from '../world/civ/civWorld.js';

export function transitionToCivilization() {
    state.phase = 2;
    state.res.food = Math.max(state.res.food, 35);
    state.res.lumber = Math.max(state.res.lumber, 30);
    state.res.stone = Math.max(state.res.stone, 15);
    state.population = 2;
    state.jobs = { farmer: 1, lumberjack: 1, quarry: 0, miner: 0, professor: 0, craftsman: 0, soldier: 0 };

    generateCivMap();
    // Place starter campfire/hut automatically
    placeBuildingOnMap('basic_housing', Math.floor(MAP_COLS / 2) - 1, Math.floor(MAP_ROWS / 2), true);
    syncCivCitizens();
    initWeatherDrops();

    AudioFX.playEvolve();
    addLog(`🌍 CHÀO MỪNG KỶ NGUYÊN VĂN MINH! Chủng tộc ${SPECIES_LIST[state.species].name} đã đặt chân lên đất liền.`, 'major');
    showToast(`🌍 Tiến hóa thành ${SPECIES_LIST[state.species].name}!`, '#fabd2f');

    recalculateEconomy();
    session.activeTab = 'main';
    session.uiDirty = true;
    emit('ui:renderAll');
    saveGame(false);
}
