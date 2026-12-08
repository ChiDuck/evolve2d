import { useState } from 'preact/hooks';
import { loc } from '../i18n/index.js';

export function SaveModal({ lang, onClose, onSaveNow, onExport, onImport, onHardReset }) {
    const [text, setText] = useState('');
    const [feedback, setFeedback] = useState('');

    function handleExport() {
        const str = onExport();
        setText(str);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(str).catch(() => {});
        }
        setFeedback(loc('ui_copy_done', null, lang));
    }

    function handleImport() {
        try {
            onImport(text);
            setFeedback(loc('ui_import_ok', null, lang));
        } catch {
            setFeedback(loc('ui_import_err', null, lang));
        }
    }

    return (
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div class="bg-[#282828] border-2 border-[#504945] rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
                <div class="flex items-center justify-between border-b border-[#3c3836] pb-3">
                    <h2 class="text-base font-extrabold text-[#fabd2f]">
                        {loc('ui_save_modal_title', null, lang)}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        class="text-[#a89984] hover:text-[#fbf1c7] text-xl font-bold px-2"
                    >
                        &times;
                    </button>
                </div>

                <div class="space-y-3">
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                onSaveNow();
                                setFeedback(loc('ui_saved_toast', null, lang));
                            }}
                            class="game-btn-primary px-3 py-1.5 rounded-lg text-xs"
                        >
                            {loc('ui_save_now', null, lang)}
                        </button>
                        <button
                            type="button"
                            onClick={handleExport}
                            class="game-btn px-3 py-1.5 rounded-lg text-xs font-bold"
                        >
                            {loc('ui_export', null, lang)}
                        </button>
                        <button
                            type="button"
                            onClick={handleImport}
                            class="game-btn-accent px-3 py-1.5 rounded-lg text-xs"
                        >
                            {loc('ui_import', null, lang)}
                        </button>
                    </div>

                    <textarea
                        value={text}
                        onInput={(e) => setText(e.currentTarget.value)}
                        rows={4}
                        placeholder="Base64 save string..."
                        class="w-full rounded-xl bg-[#1d2021] border border-[#504945] p-2.5 text-xs font-mono-num text-[#ebdbb2] focus:outline-none focus:border-[#fabd2f]"
                    />

                    {feedback && <div class="text-xs text-[#8ec07c] font-semibold">{feedback}</div>}
                </div>

                <div class="flex items-center justify-between pt-2 border-t border-[#3c3836]">
                    <button
                        type="button"
                        onClick={() => {
                            onHardReset();
                            onClose();
                        }}
                        class="game-btn-danger px-3 py-1.5 rounded-lg text-xs"
                    >
                        {loc('ui_hard_reset', null, lang)}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        class="game-btn px-3 py-1.5 rounded-lg text-xs font-bold"
                    >
                        {loc('ui_close', null, lang)}
                    </button>
                </div>
            </div>
        </div>
    );
}
