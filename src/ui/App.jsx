import { useEffect, useState } from 'preact/hooks';
import { isPlanetary as isPlanetaryState, state as liveState, subscribeState } from '../core/state.js';
import { loc } from '../i18n/index.js';
import { TopBar } from './TopBar.jsx';
import { ResourceBar } from './ResourceBar.jsx';
import { DioramaCanvas } from './DioramaCanvas.jsx';
import { PrehistoricPanel } from './PrehistoricPanel.jsx';
import { CityPanel } from './CityPanel.jsx';
import { JobsPanel } from './JobsPanel.jsx';
import { ResearchPanel } from './ResearchPanel.jsx';
import { LogPanel } from './LogPanel.jsx';
import { SaveModal } from './SaveModal.jsx';
import { DevModePanel } from './DevModePanel.jsx';

export function formatInspectEventToast(cue, lang = 'en') {
    if (!cue) return '';
    if (typeof cue === 'string') return cue;
    const vars = Array.isArray(cue.vars) ? cue.vars : [];
    const logText = cue.logKey ? loc(cue.logKey, vars, lang) : '';
    const titleText =
        cue.titleKey && cue.titleKey !== cue.logKey && !cue.titleKey.startsWith('event_')
            ? loc(cue.titleKey, null, lang)
            : '';
    if (titleText && logText) return `${titleText}: ${logText}`;
    return logText || (cue.titleKey ? loc(cue.titleKey, vars, lang) : '');
}

export function App({ initialState = liveState, actions = {}, devMode = false, devActions = {} }) {
    const [, setTick] = useState(0);
    const [activeTab, setActiveTab] = useState('evolution');
    const [saveOpen, setSaveOpen] = useState(false);
    const [devOpen, setDevOpen] = useState(false);
    const [toastMsg, setToastMsg] = useState(null);

    useEffect(() => {
        return subscribeState(() => setTick((n) => n + 1));
    }, []);

    function showToast(msg) {
        setToastMsg(msg);
    }

    useEffect(() => {
        if (!toastMsg) return;
        const id = setTimeout(() => setToastMsg(null), 2200);
        return () => clearTimeout(id);
    }, [toastMsg]);

    // Global keyboard shortcuts (disabled while typing in inputs/textareas)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        function onKeyDown(e) {
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) {
                return;
            }
            const key = e.key.toLowerCase();
            const planetary = isPlanetaryState(current);
            if (!planetary && key === 'r') {
                e.preventDefault();
                actions.onGatherRna?.();
            } else if (!planetary && key === 'f') {
                e.preventDefault();
                actions.onFormDna?.();
            } else if (e.code === 'Space') {
                e.preventDefault();
                actions.onTogglePause?.();
            } else if (key === '1') {
                actions.onSetDioramaMode?.('split');
            } else if (key === '2') {
                actions.onSetDioramaMode?.('strip');
            } else if (key === '3') {
                actions.onSetDioramaMode?.('expanded');
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [actions]);

    const current = initialState === liveState ? liveState : initialState;
    const lang = current.settings.lang;
    const mode = current.settings.dioramaMode;
    const isPlanetary = isPlanetaryState(current);

    useEffect(() => {
        if (isPlanetary && activeTab === 'evolution') {
            setActiveTab('city');
        } else if (!isPlanetary && (activeTab === 'city' || activeTab === 'jobs' || activeTab === 'research')) {
            setActiveTab('evolution');
        }
    }, [isPlanetary, activeTab]);

    const effectiveTab = isPlanetary
        ? activeTab === 'evolution'
            ? 'city'
            : activeTab
        : activeTab === 'city' || activeTab === 'jobs' || activeTab === 'research'
            ? 'evolution'
            : activeTab;

    const gridLayout =
        mode === 'split'
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-3'
            : 'flex flex-col gap-3';

    return (
        <div class="min-h-screen flex flex-col bg-[#1d2021] text-[#ebdbb2]">
            <TopBar
                state={current}
                devMode={devMode}
                devOpen={devOpen}
                onToggleDev={() => setDevOpen((v) => !v)}
                onTogglePause={() => actions.onTogglePause?.()}
                onToggleAccelerated={() => actions.onToggleAccelerated?.()}
                onSetLang={(l) => actions.onSetLang?.(l)}
                onSetDioramaMode={(m) => actions.onSetDioramaMode?.(m)}
                onToggleSound={() => actions.onToggleSound?.()}
                onOpenSaveModal={() => setSaveOpen(true)}
            />

            <ResourceBar
                state={current}
                onCraftResource={(id, count = 1) => actions.onCraftResource?.(id, count) || 0}
            />

            <main class={`flex-1 max-w-[1600px] w-full mx-auto p-2.5 sm:p-3 ${gridLayout}`}>
                <div class={mode === 'split' ? 'lg:col-span-7 xl:col-span-8 flex flex-col gap-2' : 'w-full'}>
                    <DioramaCanvas
                        state={current}
                        getState={() => current}
                        mode={mode}
                        lang={lang}
                        onGatherRna={(count = 1) => actions.onGatherRna?.(count) || 0}
                        onFormDna={(count = 1) => actions.onFormDna?.(count) || 0}
                        onGatherResource={(resId, count = 1) => actions.onGatherResource?.(resId, count) || 0}
                        onInspectEvent={(cue) => showToast(formatInspectEventToast(cue, lang))}
                    />
                </div>

                <aside
                    class={`${
                        mode === 'split' ? 'lg:col-span-5 xl:col-span-4 lg:h-[66vh]' : 'w-full'
                    } bg-[#282828] border border-[#3c3836] rounded-2xl flex flex-col overflow-hidden shadow-xl min-h-[340px]`}
                >
                    <nav class="flex border-b border-[#3c3836] bg-[#1d2021] text-xs font-bold">
                        {isPlanetary ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('city')}
                                    class={`tab-btn flex-1 py-3 px-2 text-center ${
                                        effectiveTab === 'city' ? 'active' : ''
                                    }`}
                                >
                                    🏘 {loc('ui_city_tab', null, lang)}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('jobs')}
                                    class={`tab-btn flex-1 py-3 px-2 text-center ${
                                        effectiveTab === 'jobs' ? 'active' : ''
                                    }`}
                                >
                                    ⚒ {loc('ui_jobs_tab', null, lang)}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('research')}
                                    class={`tab-btn flex-1 py-3 px-2 text-center ${
                                        effectiveTab === 'research' ? 'active' : ''
                                    }`}
                                >
                                    🔬 {loc('ui_research_tab', null, lang)}
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setActiveTab('evolution')}
                                class={`tab-btn flex-1 py-3 px-2 text-center ${
                                    effectiveTab === 'evolution' ? 'active' : ''
                                }`}
                            >
                                🧬 {loc('ui_evolution_tab', null, lang)}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setActiveTab('log')}
                            class={`tab-btn flex-1 py-3 px-2 text-center ${
                                effectiveTab === 'log' ? 'active' : ''
                            }`}
                        >
                            📜 {loc('ui_log_tab', null, lang)}
                            {current.log.length > 0 && (
                                <span class="ml-1.5 text-[10px] font-mono-num px-1.5 py-0.2 rounded-full bg-[#3c3836] text-[#a89984]">
                                    {current.log.length}
                                </span>
                            )}
                        </button>
                    </nav>

                    <div class="flex-1 overflow-y-auto p-3">
                        {effectiveTab === 'evolution' && (
                            <PrehistoricPanel
                                state={current}
                                onGatherRna={() => actions.onGatherRna?.()}
                                onFormDna={() => actions.onFormDna?.()}
                                onBuyEvolution={(id) => actions.onBuyEvolution?.(id)}
                                onNewRun={() => actions.onHardReset?.()}
                            />
                        )}
                        {effectiveTab === 'city' && (
                            <CityPanel
                                state={current}
                                onGatherResource={(resId, count = 1) => actions.onGatherResource?.(resId, count)}
                                onBuyBuilding={(id) => actions.onBuyBuilding?.(id)}
                                onToggleBuilding={(id, delta) => actions.onToggleBuilding?.(id, delta)}
                            />
                        )}
                        {effectiveTab === 'jobs' && (
                            <JobsPanel
                                state={current}
                                onAssignJob={(jobId, delta) => actions.onAssignJob?.(jobId, delta)}
                                onAssignCraftsman={(recipeId, delta) => actions.onAssignCraftsman?.(recipeId, delta)}
                                onSetDefaultJob={(jobId) => actions.onSetDefaultJob?.(jobId)}
                                onCraftResource={(id, count = 1) => actions.onCraftResource?.(id, count)}
                            />
                        )}
                        {effectiveTab === 'research' && (
                            <ResearchPanel
                                state={current}
                                onResearchTech={(id) => actions.onResearchTech?.(id)}
                            />
                        )}
                        {effectiveTab === 'log' && <LogPanel state={current} />}
                    </div>
                </aside>
            </main>

            {saveOpen && (
                <SaveModal
                    lang={lang}
                    onClose={() => setSaveOpen(false)}
                    onSaveNow={() => {
                        actions.onSaveNow?.();
                        showToast(loc('ui_saved_toast', null, lang));
                    }}
                    onExport={() => actions.onExport?.() || ''}
                    onImport={(raw) => {
                        actions.onImport?.(raw);
                        showToast(loc('ui_import_ok', null, lang));
                    }}
                    onHardReset={() => actions.onHardReset?.()}
                />
            )}

            {devMode && devOpen && (
                <DevModePanel
                    state={current}
                    devActions={devActions}
                    onHardReset={() => actions.onHardReset?.()}
                    onClose={() => setDevOpen(false)}
                />
            )}

            {toastMsg && (
                <div class="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none toast-pop">
                    <div class="bg-[#282828]/95 border border-[#b8bb26] text-[#fbf1c7] text-xs font-bold px-4 py-2 rounded-xl shadow-2xl">
                        {toastMsg}
                    </div>
                </div>
            )}
        </div>
    );
}
