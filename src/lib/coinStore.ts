//server only: the last good answers of CoinGecko on disk, so that a restart doesn't begin with nothing.
//It is only a cache: when it can't be read or written, the app goes on without it
import { getDb } from "@/lib/db";

//raise this when the shape of the saved values changes
const VERSION = 1;
const MAX_ROWS = 500;

export function readStored(key: string): { value: unknown; fetchedAt: number } | null {
    try {
        const row = getDb().prepare("SELECT value, fetched_at FROM coin_cache WHERE key = ?").get(`${VERSION}:${key}`) as { value: string; fetched_at: number } | undefined;
        return row ? { value: JSON.parse(row.value), fetchedAt: row.fetched_at } : null;
    }
    catch (err) {
        console.warn(`Couldn't read the saved answer for ${key}:`, err);
        return null;
    }
}

export function writeStored(key: string, value: unknown, fetchedAt: number) {
    try {
        const db = getDb();
        db.prepare("INSERT INTO coin_cache (key, value, fetched_at) VALUES (?, ?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value, fetched_at = excluded.fetched_at")
            .run(`${VERSION}:${key}`, JSON.stringify(value), fetchedAt);
        db.prepare("DELETE FROM coin_cache WHERE key NOT IN (SELECT key FROM coin_cache ORDER BY fetched_at DESC LIMIT ?)").run(MAX_ROWS);
    }
    catch (err) {
        console.warn(`Couldn't save the answer for ${key}:`, err);
    }
}

export function clearStored() {
    getDb().exec("DELETE FROM coin_cache");
}
