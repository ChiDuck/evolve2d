// Dev Mode activation flag controlled strictly by Vite environment variable.
// Set VITE_DEV_MODE=true in .env.local (or build env for staging/review) to enable.

export function isDevModeEnabled(env = import.meta.env) {
    if (!env) return false;
    const raw = String(env.VITE_DEV_MODE ?? '').trim().toLowerCase();
    return raw === 'true' || raw === '1';
}
