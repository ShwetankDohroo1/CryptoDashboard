//server only: the SQLite database, through the driver built into Node
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

//folder with everything that has to survive a restart: the database and the avatars
export const dataDir = () => path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || "data");

//each entry runs once, in order. Never edit one that was released, add a new one instead
const MIGRATIONS = [
    `
    CREATE TABLE users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        avatar TEXT, -- file name inside the avatars folder
        cash REAL NOT NULL,
        portfolio_since INTEGER NOT NULL, -- when trading started, or was last reset
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL
    );
    CREATE INDEX users_last_seen ON users (last_seen_at);

    -- one row per signed-in browser, only a hash of its cookie is stored
    CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL
    );
    CREATE INDEX sessions_user ON sessions (user_id);

    -- short codes that connect another device to the same user
    CREATE TABLE link_codes (
        code_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
    );

    CREATE TABLE favorites (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        coin_id TEXT NOT NULL,
        PRIMARY KEY (user_id, coin_id)
    );

    CREATE TABLE lists (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        coin_limit INTEGER, -- NULL = no limit of its own
        created_at INTEGER NOT NULL
    );
    CREATE INDEX lists_user ON lists (user_id, created_at);

    CREATE TABLE list_coins (
        list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
        coin_id TEXT NOT NULL,
        added_at INTEGER NOT NULL,
        PRIMARY KEY (list_id, coin_id)
    );

    -- what every user owns right now, cost is what those coins were bought for
    CREATE TABLE holdings (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        coin_id TEXT NOT NULL,
        quantity REAL NOT NULL CHECK (quantity > 0),
        cost REAL NOT NULL,
        PRIMARY KEY (user_id, coin_id)
    );

    CREATE TABLE trades (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        coin_id TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('buy', 'sell')),
        quantity REAL NOT NULL,
        price REAL NOT NULL,
        total REAL NOT NULL,
        profit REAL, -- realized profit, only for sells
        btc_price REAL, -- what bitcoin cost at that moment, for the bitcoin ghost
        created_at INTEGER NOT NULL
    );
    CREATE INDEX trades_user ON trades (user_id, created_at);

    CREATE TABLE alerts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        coin_id TEXT NOT NULL,
        condition TEXT NOT NULL CHECK (condition IN ('<=', '>=')),
        value REAL NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        triggered_at INTEGER
    );
    CREATE INDEX alerts_user ON alerts (user_id, created_at);
    `,
    `
    -- the last good answers of CoinGecko, see coinStore.ts
    CREATE TABLE coin_cache (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
    );
    CREATE INDEX coin_cache_age ON coin_cache (fetched_at);
    `,
];

function open() {
    mkdirSync(dataDir(), { recursive: true });
    const db = new DatabaseSync(path.join(dataDir(), "cryptodash.db"));
    try {
        db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
        migrate(db);
        return db;
    }
    catch (err) {
        db.close();
        throw err;
    }
}

function migrate(db: DatabaseSync) {
    const version = () => (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
    if (version() > MIGRATIONS.length) {
        throw new Error("The database was created by a newer version of the app");
    }
    for (let next = version(); next < MIGRATIONS.length; next++) {
        db.exec("BEGIN IMMEDIATE");
        try {
            //another process may have done it while this one waited for the lock
            if (version() === next) {
                db.exec(MIGRATIONS[next]);
                db.exec(`PRAGMA user_version = ${next + 1}`);
            }
            db.exec("COMMIT");
        }
        catch (err) {
            db.exec("ROLLBACK");
            throw err;
        }
    }
}

//one connection per process, on globalThis because Next can bundle this module separately for each route
const globalStore = globalThis as typeof globalThis & { __db?: DatabaseSync };

export const getDb = () => (globalStore.__db ??= open());

export function closeDb() {
    globalStore.__db?.close();
    globalStore.__db = undefined;
}

//runs several statements as one, nothing is saved if any of them fails. The driver is synchronous, so nothing else
//can run in between, and run must not be async
export function transaction<T>(run: (db: DatabaseSync) => T): T {
    const db = getDb();
    db.exec("BEGIN IMMEDIATE");
    try {
        const value = run(db);
        db.exec("COMMIT");
        return value;
    }
    catch (err) {
        db.exec("ROLLBACK");
        throw err;
    }
}
