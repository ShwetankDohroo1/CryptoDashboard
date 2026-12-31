//calls the real route handlers with a temporary database, only CoinGecko is replaced
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { clearCoinCache } from "@/lib/coingecko";
import { closeDb, getDb } from "@/lib/db";
import { STARTING_CASH } from "@/lib/portfolio";
import { clearRateLimits, hitRateLimit } from "@/lib/rateLimit";
import * as alerts from "@/app/api/alerts/route";
import * as alertCheck from "@/app/api/alerts/check/route";
import * as alert from "@/app/api/alerts/[id]/route";
import * as avatar from "@/app/api/me/avatar/route";
import * as avatarFile from "@/app/api/avatars/[file]/route";
import * as coins from "@/app/api/coins/route";
import * as coinRoute from "@/app/api/coins/[coinId]/route";
import * as coinHistory from "@/app/api/coins/[coinId]/history/route";
import * as favorites from "@/app/api/favorites/route";
import * as favorite from "@/app/api/favorites/[coinId]/route";
import * as link from "@/app/api/me/link/route";
import * as redeem from "@/app/api/me/link/redeem/route";
import * as list from "@/app/api/lists/[id]/route";
import * as listCoin from "@/app/api/lists/[id]/coins/[coinId]/route";
import * as lists from "@/app/api/lists/route";
import * as me from "@/app/api/me/route";
import * as portfolio from "@/app/api/portfolio/route";
import * as portfolioExport from "@/app/api/portfolio/export/route";
import * as reset from "@/app/api/portfolio/reset/route";
import * as trades from "@/app/api/trades/route";

const market: Record<string, number> = {};
let upstreamStatus = 200;
let upstreamCalls: string[] = [];
//lets a test decide when CoinGecko answers
let upstreamDelay: Promise<void> | undefined;

const marketItem = (id: string) => ({
    id, symbol: id.slice(0, 3), name: id, image: "https://coin-images.coingecko.com/coins/images/1/large/x.png", current_price: market[id],
    market_cap: 1, market_cap_rank: 1, total_volume: 1, circulating_supply: 1, price_change_percentage_24h: 1,
    sparkline_in_7d: { price: Array(168).fill(market[id]) },
});

type Handler = (req: NextRequest, ctx: { params: Promise<never> }) => Promise<Response>;
type Options = { body?: unknown; params?: Record<string, string>; headers?: Record<string, string>; query?: string };

//a browser that remembers its cookie
class Visitor {
    cookie = "";
    constructor(private ip = "1.1.1.1") { }

    async call(handler: unknown, method: string, { body, params = {}, headers = {}, query = "" }: Options = {}) {
        const isForm = body instanceof FormData;
        const req = new NextRequest(`http://localhost:3000/api/test/route${query}`, {
            method,
            headers: {
                host: "localhost:3000", "x-forwarded-for": this.ip,
                ...(this.cookie ? { cookie: this.cookie } : {}),
                ...(body && !isForm ? { "content-type": "application/json" } : {}),
                ...headers,
            },
            body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
        });
        const res = await (handler as Handler)(req, { params: Promise.resolve(params as never) });
        const setCookie = res.headers.get("set-cookie");
        if (setCookie) this.cookie = setCookie.split(";")[0].endsWith("=") ? "" : setCookie.split(";")[0];
        return res;
    }

    async json(handler: unknown, method: string, options?: Options) {
        const res = await this.call(handler, method, options);
        return { status: res.status, body: await res.json() };
    }

    trade = (type: string, coinId: string, quantity: number, expectedPrice = market[coinId]) =>
        this.json(trades.POST, "POST", { body: { type, coinId, quantity, expectedPrice } });
}

let dir: string;
let anna: Visitor;
let ben: Visitor;

beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "cryptodash-"));
    vi.stubEnv("DATA_DIR", dir);
    for (const id of Object.keys(market)) delete market[id];
    Object.assign(market, { bitcoin: 50_000, ethereum: 2_000 });
    upstreamStatus = 200;
    upstreamCalls = [];
    upstreamDelay = undefined;
    clearCoinCache();
    clearRateLimits();
    vi.stubGlobal("fetch", async (url: URL) => {
        upstreamCalls.push(String(url));
        await upstreamDelay;
        if (upstreamStatus !== 200) return new Response("{}", { status: upstreamStatus });
        const ids = url.searchParams.get("ids")?.split(",") ?? ["bitcoin", "ethereum"];
        return Response.json(ids.filter((id) => id in market).map(marketItem));
    });
    anna = new Visitor("1.1.1.1");
    ben = new Visitor("2.2.2.2");
});

afterEach(() => {
    closeDb();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
    rmSync(dir, { recursive: true });
});

const countUsers = () => (getDb().prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number }).count;

describe("restarts", () => {
    it("keep the last prices, and still say how old they are", async () => {
        const before = await anna.json(coins.GET, "GET");
        clearCoinCache({ onlyMemory: true });
        upstreamStatus = 429;
        const calls = upstreamCalls.length;
        expect(await anna.json(coins.GET, "GET")).toEqual(before);
        //still fresh, so CoinGecko isn't even asked
        expect(upstreamCalls.length).toBe(calls);

        vi.useFakeTimers({ now: Date.now() + 60 * 60 * 1000, toFake: ["Date"] });
        clearCoinCache({ onlyMemory: true });
        expect(await anna.json(coins.GET, "GET")).toEqual(before);
        expect(upstreamCalls.length).toBe(calls + 1);
        //too old to trade at
        expect((await anna.trade("buy", "bitcoin", 0.1)).status).toBe(503);
    });
});

describe("abuse", () => {
    const post = (body: BodyInit, ip = "3.3.3.3") => (lists.POST as (req: NextRequest, context: { params: Promise<never> }) => Promise<Response>)(
        new NextRequest("http://localhost/api/lists", {
            method: "POST", body, duplex: "half", headers: { "content-type": "application/json", "x-forwarded-for": ip },
        } as ConstructorParameters<typeof NextRequest>[1]),
        { params: Promise.resolve({} as never) }
    );
    it("stops reading a body that never says how large it is", async () => {
        let sent = 0;
        const endless = new ReadableStream({
            pull(controller) {
                sent += 1024;
                controller.enqueue(new Uint8Array(1024).fill(32));
            },
        });
        expect((await post(endless)).status).toBe(413);
        expect(sent).toBeLessThan(64 * 1024);
    });
    it("limits new users for everyone together, made-up addresses don't help", async () => {
        const createList = (i: number) => post(JSON.stringify({ name: "x", limit: null }), `10.0.${i >> 8}.${i & 255}`);
        for (let i = 0; i < 3000; i++) hitRateLimit("new-user", 3000, 60 * 60 * 1000);
        expect((await createList(1)).status).toBe(429);
        expect(countUsers()).toBe(0);
    });
});

describe("sessions", () => {
    it("only looking around creates nothing", async () => {
        for (const handler of [me.GET, favorites.GET, lists.GET, portfolio.GET]) {
            const res = await anna.call(handler, "GET");
            expect(res.status).toBe(200);
            expect(res.headers.get("set-cookie")).toBeNull();
        }
        expect(countUsers()).toBe(0);
    });

    it("the first save creates one user with a protected cookie", async () => {
        const res = await anna.call(favorite.PUT, "PUT", { params: { coinId: "bitcoin" } });
        expect(res.headers.get("set-cookie")).toMatch(/^cd_session=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=34560000$/);
        await anna.call(favorite.PUT, "PUT", { params: { coinId: "ethereum" } });
        expect(countUsers()).toBe(1);
        expect((await anna.json(favorites.GET, "GET")).body.coinIds.sort()).toEqual(["bitcoin", "ethereum"]);
        expect((await ben.json(favorites.GET, "GET")).body.coinIds).toEqual([]);
    });

    it("the cookie is Secure over https, and the database never holds its value", async () => {
        const res = await anna.call(favorite.PUT, "PUT", { params: { coinId: "bitcoin" }, headers: { "x-forwarded-proto": "https" } });
        expect(res.headers.get("set-cookie")).toMatch(/; Secure$/);
        const row = getDb().prepare("SELECT token_hash FROM sessions").get() as { token_hash: string };
        expect(anna.cookie).not.toContain(row.token_hash);
    });

    it("refuses writes from other sites", async () => {
        const send = (origin: string) => anna.json(favorite.PUT, "PUT", { params: { coinId: "bitcoin" }, headers: { origin } });
        expect((await send("https://evil.example")).status).toBe(403);
        expect((await send("null")).status).toBe(403);
        expect((await send("http://localhost:3000")).status).toBe(200);
    });

    it("limits how many users one address can create", async () => {
        const statuses = [];
        for (let i = 0; i < 31; i++) statuses.push((await new Visitor("9.9.9.9").call(favorite.PUT, "PUT", { params: { coinId: "bitcoin" } })).status);
        expect(statuses.slice(0, 30).every((status) => status === 200)).toBe(true);
        expect(statuses[30]).toBe(429);
        expect((await ben.call(favorite.PUT, "PUT", { params: { coinId: "bitcoin" } })).status).toBe(200);
    });

    it("a code connects a second device once", async () => {
        await anna.trade("buy", "bitcoin", 1);
        const { body } = await anna.json(link.POST, "POST");
        const phone = new Visitor("3.3.3.3");
        //typed in lowercase and with spaces
        const typed = `${body.code.slice(0, 5)} ${body.code.slice(5)}`.toLowerCase();
        expect((await phone.json(redeem.POST, "POST", { body: { code: typed } })).status).toBe(200);
        expect((await phone.json(portfolio.GET, "GET")).body.holdings).toHaveLength(1);
        expect((await ben.json(redeem.POST, "POST", { body: { code: typed } })).status).toBe(400);
    });

    it("codes run out and can't be guessed quickly", async () => {
        const { body } = await anna.json(link.POST, "POST");
        vi.useFakeTimers({ now: Date.now() + 11 * 60 * 1000, toFake: ["Date"] });
        expect((await ben.json(redeem.POST, "POST", { body: { code: body.code } })).status).toBe(400);
        for (let i = 0; i < 4; i++) await ben.json(redeem.POST, "POST", { body: { code: "WRONG" } });
        expect((await ben.json(redeem.POST, "POST", { body: { code: "WRONG" } })).status).toBe(429);
    });
});

describe("price history", () => {
    const load = (range: string, coinId = "bitcoin") => anna.json(coinHistory.GET, "GET", { params: { coinId }, query: `?range=${range}` });

    it("has the last 7 days without another request", async () => {
        await anna.call(coins.GET, "GET");
        const { status, body } = await load("7d");
        expect(status).toBe(200);
        expect(body.points).toHaveLength(168);
        expect(body.points[1].time - body.points[0].time).toBe(60 * 60 * 1000);
        expect(body.points.at(-1).price).toBe(50_000);
        expect(upstreamCalls).toHaveLength(1);
    });

    it("shows hourly prices for one day when CoinGecko is busy, but not a wrong year", async () => {
        await anna.call(coins.GET, "GET");
        upstreamStatus = 429;
        vi.spyOn(console, "warn").mockImplementation(() => { });
        expect((await load("1d")).body.points).toHaveLength(25);
        expect((await load("1y")).status).toBe(503);
    });

    it("refuses unknown coins and ranges", async () => {
        expect((await load("7d", "unknown")).status).toBe(404);
        expect((await load("5y")).status).toBe(400);
    });
});

describe("trades", () => {
    it("buys and sells at the server's price", async () => {
        expect((await anna.trade("buy", "bitcoin", 1, 50_100)).body).toEqual({ quantity: 1, price: 50_000, total: 50_000 });
        market.bitcoin = 60_000;
        clearCoinCache();
        expect((await anna.trade("sell", "bitcoin", 0.5)).status).toBe(201);

        const { body } = await anna.json(portfolio.GET, "GET");
        expect(body).toMatchObject({ cash: STARTING_CASH - 50_000 + 30_000, realizedProfit: 5_000, tradeCount: 2 });
        expect(body.holdings).toMatchObject([{ coinId: "bitcoin", quantity: 0.5, cost: 25_000 }]);
        //sold half at 60000, everything kept would be worth 60000
        expect(body.ghosts).toEqual({ bitcoin: 110_000, neverSold: 110_000 });
        //the lines in the chart belong together
        expect(body.ghostHistory.bitcoin).toHaveLength(body.history.length);
    });

    it("can't be tricked with a made up price", async () => {
        expect((await anna.trade("buy", "bitcoin", 1, 1)).status).toBe(409);
        expect((await anna.json(portfolio.GET, "GET")).body.tradeCount).toBe(0);
    });

    it("refuses too much, nonsense and unknown coins without saving anything", async () => {
        expect((await anna.trade("buy", "bitcoin", 3)).body.error).toContain("only have $100,000 in cash");
        expect((await anna.trade("sell", "bitcoin", 1)).status).toBe(400);
        expect((await anna.trade("buy", "bitcoin", -1)).status).toBe(400);
        expect((await anna.trade("buy", "bitcoin", 0)).status).toBe(400);
        expect((await anna.trade("give", "bitcoin", 1)).status).toBe(400);
        expect((await anna.trade("buy", "../../etc", 1, 5)).status).toBe(400);
        expect((await anna.trade("buy", "unknown", 1, 5)).status).toBe(404);
        const { body } = await anna.json(portfolio.GET, "GET");
        expect(body).toMatchObject({ cash: STARTING_CASH, tradeCount: 0 });
    });

    it("doesn't trade at an old price", async () => {
        await anna.trade("buy", "bitcoin", 0.1);
        upstreamStatus = 500;
        vi.spyOn(console, "warn").mockImplementation(() => { });
        vi.useFakeTimers({ now: Date.now() + 11 * 60 * 1000, toFake: ["Date"] });
        expect((await anna.trade("buy", "bitcoin", 0.1)).status).toBe(503);
    });

    it("says what holding a sold coin would have changed", async () => {
        await anna.trade("buy", "ethereum", 10);
        await anna.trade("sell", "ethereum", 10);
        market.ethereum = 1_500;
        clearCoinCache();
        const { body } = await anna.json(portfolio.GET, "GET");
        expect(body.trades[0]).toMatchObject({ type: "sell", ifHeld: -5_000 });
        expect(body.trades[1].ifHeld).toBeNull();
        expect(body.ghosts.neverSold).toBe(STARTING_CASH - 5_000);
    });

    it("exports and resets", async () => {
        await anna.trade("buy", "bitcoin", 1);
        const csv = await (await anna.call(portfolioExport.GET, "GET")).text();
        expect(csv.split("\r\n")[1]).toMatch(/^\d{4}-.*Z,buy,bitcoin,1,50000,50000,$/);
        await anna.call(reset.POST, "POST");
        expect((await anna.json(portfolio.GET, "GET")).body).toMatchObject({ cash: STARTING_CASH, holdings: [], tradeCount: 0 });
    });
});

describe("lists", () => {
    const create = async (visitor: Visitor, body: unknown) => (await visitor.json(lists.POST, "POST", { body })).body.list.id as string;

    it("adds and removes coins", async () => {
        const id = await create(anna, { name: " Big ones ", limit: 1 });
        const add = (coinId: string) => anna.json(listCoin.PUT, "PUT", { params: { id, coinId } });
        expect((await add("bitcoin")).status).toBe(200);
        expect((await add("bitcoin")).status).toBe(409);
        expect((await add("ethereum")).body.error).toBe("This list is full");
        expect((await anna.json(lists.GET, "GET")).body.lists).toMatchObject([{ name: "Big ones", coinIds: ["bitcoin"], coins: [{ id: "bitcoin" }] }]);
        expect((await anna.json(listCoin.DELETE, "DELETE", { params: { id, coinId: "bitcoin" } })).status).toBe(200);
        expect((await anna.json(list.DELETE, "DELETE", { params: { id } })).status).toBe(200);
    });

    it("belong to one user", async () => {
        const id = await create(anna, { name: "Mine" });
        await create(ben, { name: "Other" });
        expect((await ben.json(listCoin.PUT, "PUT", { params: { id, coinId: "bitcoin" } })).status).toBe(404);
        expect((await ben.json(list.DELETE, "DELETE", { params: { id } })).status).toBe(404);
        expect((await ben.json(lists.GET, "GET")).body.lists).toMatchObject([{ name: "Other" }]);
    });

    it("need a name", async () => {
        expect((await anna.json(lists.POST, "POST", { body: { name: "  " } })).body.error).toBe("Enter a name");
        expect((await anna.json(lists.POST, "POST", { body: {} })).status).toBe(400);
    });
});

describe("alerts", () => {
    const add = (visitor: Visitor, body: unknown) => visitor.json(alerts.POST, "POST", { body });
    const check = async (visitor: Visitor) => (await visitor.json(alertCheck.POST, "POST")).body;

    it("fire once, and again after they are turned back on", async () => {
        const { body: { id } } = await add(anna, { coinId: "bitcoin", condition: ">=", value: 55_000 });
        expect((await check(anna)).triggered).toEqual([]);
        market.bitcoin = 56_000;
        clearCoinCache();
        expect((await check(anna)).triggered).toMatchObject([{ id, isActive: false }]);
        const second = await check(anna);
        expect(second.triggered).toEqual([]);
        expect(second.alerts).toMatchObject([{ id, isActive: false }]);

        expect((await ben.json(alert.PUT, "PUT", { params: { id } })).status).toBe(404);
        await anna.json(alert.PUT, "PUT", { params: { id } });
        expect((await check(anna)).triggered).toHaveLength(1);
    });

    it("work for coins outside the top 100", async () => {
        market.tiny = 0.5;
        await add(anna, { coinId: "tiny", condition: "<=", value: 1 });
        expect((await check(anna)).triggered).toMatchObject([{ coinId: "tiny", coin: { name: "tiny" } }]);
    });

    it("don't fire without a price", async () => {
        await add(anna, { coinId: "bitcoin", condition: "<=", value: 1 });
        upstreamStatus = 500;
        clearCoinCache();
        expect(await check(anna)).toMatchObject({ triggered: [], alerts: [{ isActive: true, coin: null }] });
    });

    it("check their input", async () => {
        expect((await add(anna, { coinId: "bitcoin", condition: "==", value: 1 })).status).toBe(400);
        expect((await add(anna, { coinId: "bitcoin", condition: ">=", value: "1" })).status).toBe(400);
        expect((await add(anna, { coinId: "bitcoin", condition: ">=", value: -1 })).status).toBe(400);
    });
});

describe("profile", () => {
    it("saves only valid values", async () => {
        const put = (body: unknown) => anna.json(me.PUT, "PUT", { body });
        expect((await put({ username: "Anna", email: "" })).body.profile).toMatchObject({ username: "Anna", email: "" });
        expect((await put({ username: "Anna", email: "nope" })).status).toBe(400);
        expect((await put({ username: "x".repeat(41), email: "" })).status).toBe(400);
        expect((await put({ email: "" })).status).toBe(400);
        expect((await anna.json(me.GET, "GET")).body.profile.username).toBe("Anna");
    });

    const upload = async (bytes: number[], name = "me.png") => {
        const form = new FormData();
        form.append("file", new File([new Uint8Array(bytes)], name, { type: "image/png" }));
        return anna.json(avatar.POST, "POST", { body: form, headers: { "content-length": String(bytes.length + 200) } });
    };
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1];

    it("stores a picture, serves it, and removes the previous one", async () => {
        await upload(png);
        const { body } = await upload(png);
        expect(readdirSync(path.join(dir, "avatars"))).toHaveLength(1);
        const res = await anna.call(avatarFile.GET, "GET", { params: { file: body.avatarUrl.split("/").at(-1) } });
        expect(res.headers.get("content-type")).toBe("image/png");
        expect([...new Uint8Array(await res.arrayBuffer())]).toEqual(png);
    });

    it("only accepts real pictures, and serves nothing else", async () => {
        expect((await upload([...Buffer.from("<svg onload=alert(1)>")])).status).toBe(415);
        expect((await upload(Array(2 * 1024 * 1024 + 1).fill(0))).status).toBe(413);
        expect((await anna.call(avatarFile.GET, "GET", { params: { file: "../cryptodash.db" } })).status).toBe(404);
    });

    it("deleting removes every trace", async () => {
        await upload(png);
        await anna.trade("buy", "bitcoin", 1);
        await anna.json(lists.POST, "POST", { body: { name: "x" } });
        const before = anna.cookie;
        await anna.call(me.DELETE, "DELETE");
        expect(anna.cookie).toBe("");
        for (const table of ["users", "sessions", "trades", "holdings", "lists"]) {
            expect(getDb().prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()).toEqual({ count: 0 });
        }
        expect(readdirSync(path.join(dir, "avatars"))).toHaveLength(0);
        anna.cookie = before;
        expect((await anna.json(portfolio.GET, "GET")).body.tradeCount).toBe(0);
    });
});

describe("CoinGecko", () => {
    it("is asked once for many visitors", async () => {
        await Promise.all([anna, ben, anna, ben].map((visitor) => visitor.call(coins.GET, "GET")));
        await anna.call(coinRoute.GET, "GET", { params: { coinId: "ethereum" } });
        await anna.call(coinRoute.GET, "GET", { params: { coinId: "BITCOIN" } });
        expect(upstreamCalls).toHaveLength(1);
    });

    it("is left alone after it says it is too busy", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => { });
        upstreamStatus = 429;
        const { status, body } = await anna.json(coins.GET, "GET");
        expect(status).toBe(503);
        expect(body.error).toBe("The price service is busy. Wait a minute, then try again.");
        for (let i = 0; i < 5; i++) await anna.call(coinRoute.GET, "GET", { params: { coinId: `coin-${i}` } });
        expect(upstreamCalls).toHaveLength(1);
    });

    it("can fail without taking old prices away", async () => {
        const { body: before } = await anna.json(coins.GET, "GET");
        vi.spyOn(console, "warn").mockImplementation(() => { });
        upstreamStatus = 500;
        vi.useFakeTimers({ now: Date.now() + 5 * 60 * 1000, toFake: ["Date"] });
        expect(await anna.json(coins.GET, "GET")).toEqual({ status: 200, body: before });
    });

    it("can be slow without keeping visitors waiting, only trades wait for the current price", async () => {
        const { body: before } = await anna.json(coins.GET, "GET");
        vi.useFakeTimers({ now: Date.now() + 5 * 60 * 1000, toFake: ["Date"] });
        let answer = () => { };
        upstreamDelay = new Promise((resolve) => { answer = resolve; });
        market.bitcoin = 60_000;
        expect((await anna.json(coins.GET, "GET")).body).toEqual(before);
        expect((await anna.json(coins.GET, "GET")).body).toEqual(before);
        const trade = anna.trade("buy", "bitcoin", 0.1);
        answer();
        expect((await trade).body.price).toBe(60_000);
        expect((await anna.json(coins.GET, "GET")).body.coins[0].priceUsd).toBe(60_000);
        //all of them shared one refresh
        expect(upstreamCalls).toHaveLength(2);
    });

    it("sends the browser a short price line", async () => {
        const { body } = await anna.json(coins.GET, "GET");
        expect(body.coins[0].sparkline).toHaveLength(28);
    });
});

it("errors never show internal details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => { });
    closeDb();
    vi.stubEnv("DATA_DIR", "/dev/null/nowhere");
    const { status, body } = await anna.json(favorite.PUT, "PUT", { params: { coinId: "bitcoin" } });
    expect(status).toBe(500);
    expect(body).toEqual({ error: "Something went wrong. Try again." });
    expect(String(log.mock.calls[0][1])).toContain("/dev/null");
});
