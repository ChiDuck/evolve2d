import { useEffect, useState } from 'preact/hooks';
import { state as liveState, subscribeState } from '../core/state.js';
import { loc } from '../i18n/index.js';
import { TopBar } from './TopBar.jsx';
import { ResourceBar } from './ResourceBar.jsx';
import { DioramaCanvas } from './DioramaCanvas.jsx';
import { PrehistoricPanel } from './PrehistoricPanel.jsx';
import { LogPanel } from './LogPanel.jsx';
import { SaveModal } from './SaveModal.jsx';

export function App({
    initialState = liveState,
    actions = {},
}) {
    const [, setTick] = useState(0);
    const [activeTab, setActiveTab] = useState('evolution');
    const [saveOpen, setSaveOpen] = useState(false);

    useEffect(() => {
        return subscribeState(() => setTick((n) => n + 1));
    }, []);

    const current = initialState === liveState ? liveState : initialState;
    const lang = current.settings.lang;
    const mode = current.settings.dioramaMode;

    const gridLayout =
        mode === 'split'
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-3'
            : 'flex flex-col gap-3';

    return (
        <div class="min-h-screen flex flex-col bg-[#1d2021] text-[#ebdbb2]">
            <TopBar
                state={current}
                onTogglePause={() => actions.onTogglePause?.()}
                onToggleAccelerated={() => actions.onToggleAccelerated?.()}
                onSetLang={(l) => actions.onSetLang?.(l)}
                onSetDioramaMode={(m) => actions.onSetDioramaMode?.(m)}
                onToggleSound={() => actions.onToggleSound?.()}
                onOpenSaveModal={() => setSaveOpen(true)}
            />

            <ResourceBar state={current} />

            <main class={`flex-1 max-w-[1600px] w-full mx-auto p-2.5 sm:p-3 ${gridLayout}`}>
                <div class={mode === 'split' ? 'lg:col-span-7 xl:col-span-8 flex flex-col gap-2' : 'w-full'}>
                    <DioramaCanvas
                        getState={() => current}
                        mode={mode}
                        lang={lang}
                        onGatherRna={() => actions.onGatherRna?.() || false}
                        onFormDna={() => actions.onFormDna?.() || false}
                    />
                </div>

                <aside
                    class={`${
                        mode === 'split' ? 'lg:col-span-5 xl:col-span-4 lg:h-[66vh]' : 'w-full'
                    } bg-[#282828] border border-[#3c3836] rounded-2xl flex flex-col overflow-hidden shadow-xl min-h-[340px]`}
                >
                    <nav class="flex border-b border-[#3c3836] bg-[#1d2021] text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setActiveTab('evolution')}
                            class={`tab-btn flex-1 py-3 px-2 text-center ${
                                activeTab === 'evolution' ? 'active' : ''
                            }`}
                        >
                            🧬 {loc('ui_evolution_tab', null, lang)}
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('log')}
                            class={`tab-btn flex-1 py-3 px-2 text-center ${
                                activeTab === 'log' ? 'active' : ''
                            }`}
                        >
                            📜 {loc('ui_log_tab', null, lang)}
                        </button>
                    </nav>

                    <div class="flex-1 overflow-y-auto p-3">
                        {activeTab === 'evolution' ? (
                            <PrehistoricPanel
                                state={current}
                                onGatherRna={() => actions.onGatherRna?.()}
                                onFormDna={() => actions.onFormDna?.()}
                                onBuyEvolution={(id) => actions.onBuyEvolution?.(id)}
                                onNewRun={() => actions.onHardReset?.()}
                            />
                        ) : (
                            <LogPanel state={current} />
                        )}
                    </div>
                </aside>
            </main>

            {saveOpen && (
                <SaveModal
                    lang={lang}
                    onClose={() => setSaveOpen(false)}
                    onSaveNow={() => actions.onSaveNow?.()}
                    onExport={() => actions.onExport?.() || ''}
                    onImport={(raw) => actions.onImport?.(raw)}
                    onHardReset={() => actions.onHardReset?.()}
                />
            )}
        </div>
    );
}
