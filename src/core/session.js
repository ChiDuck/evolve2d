// Per-session UI state. Not persisted in saves.
export const session = {
    /** Active side-panel tab: 'main' | 'civics' | 'research' | 'log' */
    activeTab: 'main',
    /** Building id being placed manually on the map, or null */
    buildModeType: null,
    /** When true the HUD/tabs are re-rendered on the next frame */
    uiDirty: true,
};
