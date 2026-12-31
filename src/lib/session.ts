//server only: who is asking. A visitor gets a user and a random secret in a cookie the first time they save something
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getDb, transaction } from "@/lib/db";
import { STARTING_CASH } from "@/lib/portfolio";
import { deleteAvatarFile } from "@/lib/avatar";
import { SITE_URL } from "@/lib/site";

export const SESSION_COOKIE = "cd_session";
const DAY = 24 * 60 * 60 * 1000;
//browsers don't keep cookies longer than this
const SESSION_DAYS = 400;
const LINK_CODE_TTL = 10 * 60 * 1000;
//no 0/O or 1/I/L, so that a code can be read out and typed
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 10;

export type User = {
    id: string;
    username: string;
    email: string;
    avatar: string | null;
    cash: number;
    portfolio_since: number;
    created_at: number;
    last_seen_at: number;
};

const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");

export function findUser(token: string | undefined): User | null {
    if (!token) return null;
    const user = getDb().prepare("SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ?").get(hash(token));
    return (user as User | undefined) ?? null;
}

//for pages, route handlers get their user from route()
export const currentUser = async () => findUser((await cookies()).get(SESSION_COOKIE)?.value);

//true about once a day per user, the cookie should then be sent again so that it doesn't run out
export function touchUser(user: User, now = Date.now()): boolean {
    if (now - user.last_seen_at < DAY) return false;
    getDb().prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").run(now, user.id);
    return true;
}

export function createSession(userId: string): string {
    const token = randomBytes(32).toString("base64url");
    getDb().prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)").run(hash(token), userId, Date.now());
    return token;
}

export function createUser(): { user: User; token: string } {
    removeExpired();
    const now = Date.now();
    const user: User = {
        id: randomUUID(), username: "", email: "", avatar: null, cash: STARTING_CASH,
        portfolio_since: now, created_at: now, last_seen_at: now,
    };
    const token = transaction((db) => {
        db.prepare("INSERT INTO users (id, cash, portfolio_since, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?)").run(user.id, user.cash, now, now, now);
        return createSession(user.id);
    });
    return { user, token };
}

export function deleteUser(user: User) {
    //everything else goes with it through ON DELETE CASCADE
    getDb().prepare("DELETE FROM users WHERE id = ?").run(user.id);
    deleteAvatarFile(user.avatar);
}

let lastCleanup = 0;

//users whose cookie has run out can never come back
function removeExpired(now = Date.now()) {
    if (now - lastCleanup < DAY) return;
    lastCleanup = now;
    const db = getDb();
    db.prepare("DELETE FROM link_codes WHERE expires_at < ?").run(now);
    const expired = db.prepare("SELECT * FROM users WHERE last_seen_at < ?").all(now - (SESSION_DAYS + 1) * DAY);
    for (const user of expired) deleteUser(user as User);
}

//a code to type on another device, using it there signs that device in as the same user
export function createLinkCode(userId: string): { code: string; expiresAt: number } {
    const code = Array.from(randomBytes(CODE_LENGTH), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
    const expiresAt = Date.now() + LINK_CODE_TTL;
    transaction((db) => {
        db.prepare("DELETE FROM link_codes WHERE user_id = ?").run(userId);
        db.prepare("INSERT INTO link_codes (code_hash, user_id, expires_at) VALUES (?, ?, ?)").run(hash(code), userId, expiresAt);
    });
    return { code, expiresAt };
}

//works once, returns the session token for the device that typed the code
export function redeemLinkCode(input: string): string | null {
    const code = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
    return transaction((db) => {
        const row = db.prepare("DELETE FROM link_codes WHERE code_hash = ? RETURNING user_id, expires_at").get(hash(code)) as { user_id: string; expires_at: number } | undefined;
        if (!row || row.expires_at < Date.now()) return null;
        return createSession(row.user_id);
    });
}

export const removeSession = (token: string | undefined) => {
    if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hash(token));
};

//Secure would make the browser drop the cookie when the app is opened over http, for example on your own network
export function sessionCookie(token: string | null, isHttps: boolean): string {
    const parts = [`${SESSION_COOKIE}=${token ?? ""}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${token ? SESSION_DAYS * DAY / 1000 : 0}`];
    if (isHttps || SITE_URL.startsWith("https://")) parts.push("Secure");
    return parts.join("; ");
}
