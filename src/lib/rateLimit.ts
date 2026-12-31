//counts requests in memory, which is enough because the app runs as one process (SQLite needs that anyway)
type Window = { count: number; resetAt: number };

const globalStore = globalThis as typeof globalThis & { __rateLimits?: Map<string, Window> };
const windows = (globalStore.__rateLimits ??= new Map<string, Window>());

const MAX_KEYS = 20_000;

//returns 0 when the request is allowed, otherwise the seconds to wait
export function hitRateLimit(key: string, limit: number, windowMs: number, now = Date.now()): number {
    let entry = windows.get(key);
    if (!entry || entry.resetAt <= now) {
        if (windows.size >= MAX_KEYS) removeOldest(now);
        entry = { count: 0, resetAt: now + windowMs };
        windows.delete(key);
        windows.set(key, entry);
    }
    entry.count++;
    return entry.count > limit ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

function removeOldest(now: number) {
    for (const [key, entry] of windows) {
        if (entry.resetAt <= now) windows.delete(key);
    }
    //still full of live windows, drop the ones that started first
    for (const key of windows.keys()) {
        if (windows.size < MAX_KEYS * 0.9) break;
        windows.delete(key);
    }
}

export const clearRateLimits = () => windows.clear();
