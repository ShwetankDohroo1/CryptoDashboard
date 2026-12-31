//copies the database while the app keeps running, and the avatars next to it: npm run backup [folder]
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { backup, DatabaseSync } from "node:sqlite";

const dataDir = path.resolve(process.env.DATA_DIR || "data");
const source = path.join(dataDir, "cryptodash.db");
if (!existsSync(source)) {
    console.error(`There is no database at ${source}`);
    process.exit(1);
}

const target = path.resolve(process.argv[2] || "backups", new Date().toISOString().replace(/[:.]/g, "-"));
mkdirSync(target, { recursive: true });

const db = new DatabaseSync(source, { readOnly: true });
await backup(db, path.join(target, "cryptodash.db"));
db.close();

const avatars = path.join(dataDir, "avatars");
if (existsSync(avatars)) cpSync(avatars, path.join(target, "avatars"), { recursive: true });
console.log(`Saved to ${target}`);
