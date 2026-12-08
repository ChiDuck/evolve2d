import { session } from '../core/session.js';
import { renderActionButtons } from './actionBar.js';
import { renderTopAndResources } from './hud.js';
import { renderCivicsTab } from './tabs/civicsTab.js';
import { renderLogTab } from './tabs/logTab.js';
import { renderMainTab } from './tabs/mainTab.js';
import { renderResearchTab } from './tabs/researchTab.js';

const TAB_RENDERERS = {
    main: renderMainTab,
    civics: renderCivicsTab,
    research: renderResearchTab,
    log: renderLogTab,
};

export function switchTab(tabId) {
    session.activeTab = tabId;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    Object.keys(TAB_RENDERERS).forEach(id => {
        document.getElementById(`tab-${id}`).classList.toggle('hidden', id !== tabId);
    });
    renderAllUI();
}

/** Render only the currently visible tab. */
export function renderActiveTab() {
    TAB_RENDERERS[session.activeTab]?.();
}

export function renderAllUI() {
    renderTopAndResources();
    renderActionButtons();
    renderActiveTab();
}
