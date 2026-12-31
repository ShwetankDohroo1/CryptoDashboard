//server only: shared behaviour of all route handlers
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UpstreamError } from "@/lib/coingecko";
import { coinIdSchema } from "@/lib/coinId";
import { hitRateLimit } from "@/lib/rateLimit";
import { createUser, findUser, SESSION_COOKIE, sessionCookie, touchUser, User } from "@/lib/session";

const MINUTE = 60 * 1000;
const MAX_JSON_BYTES = 16 * 1024;
const MAX_NEW_USERS_PER_HOUR = 3000;

//an error whose message is meant for the visitor
export class ApiError extends Error {
    constructor(public status: number, message: string, public headers: Record<string, string> = {}) {
        super(message);
    }
}

type Context<P> = {
    req: NextRequest;
    params: P;
    //null for visitors who never saved anything
    user: User | null;
    //creates the user if there is none yet
    requireUser: () => User;
    //signs this browser in as someone else, or out with null
    setSession: (token: string | null) => void;
    limit: (name: string, max: number, windowMs?: number) => void;
};

type Options = {
    //requests per minute and ip, shared by everything under the same /api/<name>
    perMinute?: number;
};

//the proxy in front adds the address it saw at the end, anything before that could be made up by the client.
//Without a proxy all of it could be, so limits that protect the disk also count everyone together
const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim().slice(0, 45) || "unknown";

const isHttps = (req: NextRequest) => (req.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? req.nextUrl.protocol.replace(":", "")) === "https";

//browsers send Origin with every write, so another site can't use the visitor's cookie
function checkOrigin(req: NextRequest) {
    const origin = req.headers.get("origin");
    if (!origin) return;
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
    let originHost = "";
    try {
        originHost = new URL(origin).host;
    }
    catch { /* "null" and other odd values never match */ }
    if (originHost !== host) throw new ApiError(403, "Request from another site");
}

function checkLimit(key: string, max: number, windowMs = MINUTE) {
    const wait = hitRateLimit(key, max, windowMs);
    if (wait) throw new ApiError(429, "Too many requests. Wait a moment, then try again.", { "Retry-After": String(wait) });
}

export function route<P = Record<string, never>>(options: Options, handler: (ctx: Context<P>) => Promise<Response> | Response) {
    return async (req: NextRequest, { params }: { params: Promise<P> }): Promise<Response> => {
        const token = req.cookies.get(SESSION_COOKIE)?.value;
        const isWrite = req.method !== "GET" && req.method !== "HEAD";
        let cookie: string | undefined;
        let response: Response;

        try {
            const limit: Context<P>["limit"] = (name, max, windowMs) => checkLimit(`${name}:${clientIp(req)}`, max, windowMs);
            limit(`${req.method} ${routeName(req)}`, options.perMinute ?? (isWrite ? 60 : 240));
            if (isWrite) checkOrigin(req);

            const ctx: Context<P> = {
                req,
                params: await params,
                user: findUser(token),
                requireUser: () => {
                    if (ctx.user) return ctx.user;
                    limit("new-user", 30, 60 * MINUTE);
                    checkLimit("new-user", MAX_NEW_USERS_PER_HOUR, 60 * MINUTE);
                    const created = createUser();
                    ctx.user = created.user;
                    ctx.setSession(created.token);
                    return created.user;
                },
                setSession: (value) => {
                    cookie = sessionCookie(value, isHttps(req));
                },
                limit,
            };
            if (ctx.user && token && touchUser(ctx.user)) ctx.setSession(token);

            response = await handler(ctx);
        }
        catch (err) {
            response = errorResponse(err, req);
        }

        if (cookie) response.headers.append("Set-Cookie", cookie);
        if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", "no-store");
        return response;
    };
}

//the path without ids, so that a limit counts all coins or lists together
const routeName = (req: NextRequest) => req.nextUrl.pathname.split("/").slice(0, 3).join("/");

function errorResponse(err: unknown, req: NextRequest) {
    if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message }, { status: err.status, headers: err.headers });
    }
    if (err instanceof z.ZodError) {
        return NextResponse.json({ error: err.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    }
    if (err instanceof UpstreamError) {
        console.warn(`${req.method} ${req.nextUrl.pathname}: ${err.message}`);
        return NextResponse.json({ error: "The price service is busy. Wait a minute, then try again." }, { status: 503, headers: { "Retry-After": "60" } });
    }
    //details stay in the log
    console.error(`${req.method} ${req.nextUrl.pathname} failed:`, err);
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
}

export async function readJson<T>(req: NextRequest, schema: z.ZodType<T>): Promise<T> {
    if (!req.headers.get("content-type")?.startsWith("application/json")) throw new ApiError(415, "Expected JSON");
    const text = await readText(req);
    let body: unknown;
    try {
        body = JSON.parse(text);
    }
    catch {
        throw new ApiError(400, "Invalid JSON");
    }
    return schema.parse(body);
}

//stops reading as soon as there is too much, the size in the headers can be missing or wrong
async function readText(req: NextRequest) {
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of req.body ?? []) {
        size += chunk.byteLength;
        if (size > MAX_JSON_BYTES) throw new ApiError(413, "Request is too large");
        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString("utf8");
}

export const parseCoinId = (value: string) => coinIdSchema.parse(value);
