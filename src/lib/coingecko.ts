//server only: the one place that talks to CoinGecko, only import this from server components and route handlers
import { Coin, GlobalStats, PricePoint } from "@/types";
import { clearStored, readStored, writeStored } from "@/lib/coinStore";
import { Currency } from "@/lib/currencies";
import { thinOut } from "@/lib/chart";
import { ifQuick } from "@/lib/ifQuick";

const BASE_URL = "https://api.coingecko.com/api/v3";
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

//CoinGecko's free key allows about 10,000 calls a month, raise this to make them last
const PRICE_TTL = Math.max(30, Number(process.env.PRICE_CACHE_SECONDS) || 60) * SECOND;
const GLOBAL_TTL = 10 * MINUTE;
const RATES_TTL = 60 * MINUTE;

//chart ranges we support: CoinGecko's days param and how long the answer stays good enough
const HISTORY_RANGES: Record<string, { days: number; ttl: number }> = {
    "1d": { days: 1, ttl: 5 * MINUTE },
    "7d": { days: 7, ttl: 30 * MINUTE },
    "30d": { days: 30, ttl: 60 * MINUTE },
    "90d": { days: 90, ttl: 60 * MINUTE },
    "1y": { days: 365, ttl: 6 * 60 * MINUTE },
};

//a year of daily prices stays complete, the Strategy Lab needs every day
const MAX_HISTORY_POINTS = 400;

//how long a refresh may keep a visitor waiting when there is an older answer, and how old that one may be.
//Trades accept nothing old, pages everything because the browser refreshes old prices right away
const PATIENCE = 200;
const ACCEPT_AGE = 10 * MINUTE;
type Options = { acceptAge?: number };

//any failure to get data from CoinGecko
export class UpstreamError extends Error {
    constructor(message: string, public status?: number) {
        super(message);
    }
}

type Entry = { value?: unknown; fetchedAt: number; retryAt: number; pending?: Promise<Fetched<unknown>> };
export type Fetched<T> = { value: T; fetchedAt: number };

//kept on globalThis because Next can bundle this module separately for each route
const globalStore = globalThis as typeof globalThis & { __coinCache?: Map<string, Entry>; __coinPauseUntil?: number };
const cache = (globalStore.__coinCache ??= new Map<string, Entry>());
const MAX_ENTRIES = 500;

//caches successful responses, shares in-flight requests and falls back to stale data on errors.
//When CoinGecko is slow an older answer is used and the refresh goes on for the next visitor
async function cached<T>(key: string, ttl: number, load: () => Promise<T>, { acceptAge = ACCEPT_AGE }: Options = {}): Promise<Fetched<T>> {
    const entry: Entry = cache.get(key) ?? { fetchedAt: 0, ...readStored(key), retryAt: 0 };
    //moves it to the end, so that the oldest unused entries are the first ones in the map
    cache.delete(key);
    cache.set(key, entry);
    if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);

    const stale = () => ({ value: entry.value as T, fetchedAt: entry.fetchedAt });
    const now = Date.now();
    const wait = async (pending: Promise<Fetched<T>>) => {
        const isGoodEnough = entry.fetchedAt && now - entry.fetchedAt < acceptAge;
        return isGoodEnough ? await ifQuick(pending, PATIENCE) ?? stale() : pending;
    };
    if (entry.pending) return wait(entry.pending as Promise<Fetched<T>>);
    if (entry.fetchedAt && now - entry.fetchedAt < ttl) return stale();

    //after a failure wait a little, otherwise every visitor would add another failing request
    if (now < Math.max(entry.retryAt, globalStore.__coinPauseUntil ?? 0)) {
        if (entry.fetchedAt) return stale();
        throw new UpstreamError(`Waiting before asking for ${key} again`);
    }

    entry.pending = load().then(
        (value) => {
            entry.value = value;
            entry.fetchedAt = Date.now();
            writeStored(key, value, entry.fetchedAt);
            return { value, fetchedAt: entry.fetchedAt };
        },
        (err) => {
            entry.retryAt = Date.now() + 15 * SECOND;
            if (!entry.fetchedAt) throw err;
            console.warn(`CoinGecko request failed, serving stale data for ${key}: ${err instanceof Error ? err.message : err}`);
            return stale();
        }
    ).finally(() => {
        entry.pending = undefined;
    });
    return wait(entry.pending as Promise<Fetched<T>>);
}

async function request<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    const url = new URL(BASE_URL + path);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
    //the key is optional, it only raises the rate limit
    const apiKey = process.env.COINGECKO_API_KEY;

    let response: Response;
    try {
        response = await fetch(url, {
            headers: { accept: "application/json", ...(apiKey ? { "x-cg-demo-api-key": apiKey } : {}) },
            signal: AbortSignal.timeout(10 * SECOND),
            cache: "no-store",
        });
    }
    catch (err) {
        throw new UpstreamError(`${path}: ${err instanceof Error ? err.message : "network error"}`);
    }
    if (response.status === 429) {
        //the limit is shared by all requests, so all of them have to wait
        const seconds = Number(response.headers.get("retry-after")) || 60;
        globalStore.__coinPauseUntil = Date.now() + Math.min(seconds, 300) * SECOND;
    }
    if (!response.ok) throw new UpstreamError(`${path}: status ${response.status}`, response.status);
    try {
        return await response.json() as T;
    }
    catch {
        throw new UpstreamError(`${path}: the answer was not valid JSON`);
    }
}

//one item of /coins/markets, numbers can be null for thinly traded coins
type MarketItem = {
    id: string;
    symbol: string;
    name: string;
    image: string | null;
    current_price: number | null;
    market_cap: number | null;
    market_cap_rank: number | null;
    fully_diluted_valuation: number | null;
    total_volume: number | null;
    high_24h: number | null;
    low_24h: number | null;
    circulating_supply: number | null;
    max_supply: number | null;
    ath: number | null;
    ath_change_percentage: number | null;
    ath_date: string | null;
    price_change_percentage_24h: number | null;
    price_change_percentage_1h_in_currency?: number | null;
    price_change_percentage_7d_in_currency?: number | null;
    sparkline_in_7d?: { price: number[] };
};

//a coin with its price of every hour of the last 7 days. Those stay on the server, the browser gets a short version
type MarketCoin = { coin: Coin; hourly: number[] };

const SPARKLINE_POINTS = 28;

const shorten = (prices: number[]) => {
    if (prices.length <= SPARKLINE_POINTS) return prices;
    const step = (prices.length - 1) / (SPARKLINE_POINTS - 1);
    return Array.from({ length: SPARKLINE_POINTS }, (_, i) => Number(prices[Math.round(i * step)].toPrecision(5)));
};

const toMarketCoin = (item: MarketItem): MarketCoin => {
    const hourly = item.sparkline_in_7d?.price ?? [];
    return {
        hourly,
        coin: {
            id: item.id,
            rank: item.market_cap_rank ?? 0,
            name: item.name,
            symbol: item.symbol.toUpperCase(),
            image: item.image?.startsWith("https://") ? item.image : null,
            priceUsd: item.current_price ?? 0,
            supply: item.circulating_supply ?? 0,
            maxSupply: item.max_supply ?? null,
            marketCap: item.market_cap ?? 0,
            fullyDiluted: item.fully_diluted_valuation ?? null,
            volume24h: item.total_volume ?? 0,
            high24h: item.high_24h ?? null,
            low24h: item.low_24h ?? null,
            change1h: item.price_change_percentage_1h_in_currency ?? null,
            change24h: item.price_change_percentage_24h ?? 0,
            change7d: item.price_change_percentage_7d_in_currency ?? null,
            ath: item.ath ?? null,
            athChange: item.ath_change_percentage ?? null,
            athDate: item.ath_date ?? null,
            sparkline: shorten(hourly),
        },
    };
};

const requestMarkets = async (params: Record<string, string | number>) => {
    const items = await request<MarketItem[]>("/coins/markets", {
        vs_currency: "usd", sparkline: "true", price_change_percentage: "1h,24h,7d", ...params,
    });
    if (!Array.isArray(items)) throw new UpstreamError("/coins/markets: unexpected answer");
    return items.map(toMarketCoin);
};

const getTopMarkets = (options?: Options) =>
    cached("top", PRICE_TTL, () => requestMarkets({ order: "market_cap_desc", per_page: 100, page: 1 }), options);

export async function getTopCoins(options?: Options): Promise<Fetched<Coin[]>> {
    const { value, fetchedAt } = await getTopMarkets(options);
    return { value: value.map(({ coin }) => coin), fetchedAt };
}

export type Quote = MarketCoin & { fetchedAt: number };

//the coins that exist, by id. Uses the cached top 100 first, so that most lookups don't cost an extra request
export async function getQuotes(coinIds: string[], options?: Options): Promise<Map<string, Quote>> {
    const quotes = new Map<string, Quote>();
    const add = ({ value, fetchedAt }: Fetched<MarketCoin[]>) => {
        for (const item of value) quotes.set(item.coin.id, { ...item, fetchedAt });
    };
    const wanted = [...new Set(coinIds)];
    if (!wanted.length) return quotes;

    let topError: unknown;
    try {
        add(await getTopMarkets(options));
    }
    catch (err) {
        topError = err;
    }
    const missing = wanted.filter((id) => !quotes.has(id)).sort();
    for (let i = 0; i < missing.length; i += 100) {
        const ids = missing.slice(i, i + 100).join(",");
        add(await cached(`ids:${ids}`, PRICE_TTL, () => requestMarkets({ ids, per_page: 100 }), options));
    }
    if (topError && !quotes.size) throw topError;
    return quotes;
}

//like getQuotes, but an outage only means that prices are missing
export const getQuotesIfAvailable = (coinIds: string[], options?: Options) =>
    getQuotes(coinIds, options).catch((err) => {
        if (err instanceof UpstreamError) return new Map<string, Quote>();
        throw err;
    });

//null when CoinGecko doesn't know the coin. Ids are almost always lowercase, so BITCOIN finds bitcoin
export async function getCoin(coinId: string, options?: Options): Promise<Fetched<Coin> | null> {
    for (const id of new Set([coinId.toLowerCase(), coinId])) {
        const quote = (await getQuotes([id], options)).get(id);
        if (quote) return { value: quote.coin, fetchedAt: quote.fetchedAt };
    }
    return null;
}

export const isHistoryRange = (range: string) => Object.hasOwn(HISTORY_RANGES, range);

//the price of every hour of the last 7 days came along with the current one, so this costs no request
async function getRecentPrices(coinId: string, hours: number): Promise<PricePoint[] | null> {
    const quote = (await getQuotes([coinId])).get(coinId);
    if (!quote) return null;
    const prices = [...quote.hourly.slice(0, -1), quote.coin.priceUsd].slice(-hours - 1);
    return prices.map((price, i) => ({ time: quote.fetchedAt - (prices.length - 1 - i) * HOUR, price: shortPrice(price) }));
}

//more digits than anyone can see in a chart only make the page heavier
const shortPrice = (price: number) => Number(price.toPrecision(8));

//null when CoinGecko doesn't know the coin
export async function getCoinHistory(coinId: string, range: string): Promise<PricePoint[] | null> {
    if (range === "7d") {
        const recent = await getRecentPrices(coinId, 7 * 24);
        if (!recent || recent.length > 1) return recent;
    }
    try {
        return await requestHistory(coinId, range);
    }
    catch (err) {
        if (range !== "1d" || !(err instanceof UpstreamError)) throw err;
        //one price per hour is less detailed, but better than no chart
        const recent = await getRecentPrices(coinId, 24).catch(() => null);
        if (!recent || recent.length < 2) throw err;
        return recent;
    }
}

async function requestHistory(coinId: string, range: string): Promise<PricePoint[] | null> {
    const { days, ttl } = HISTORY_RANGES[range];
    const { value } = await cached(`history:${coinId}:${range}`, ttl, async () => {
        try {
            const data = await request<{ prices: [number, number][] }>(`/coins/${encodeURIComponent(coinId)}/market_chart`, { vs_currency: "usd", days });
            //a chart is about 1000 pixels wide, thousands of points would only make it slower
            return thinOut(data.prices.map(([time, price]) => ({ time, price: shortPrice(price) })), MAX_HISTORY_POINTS);
        }
        catch (err) {
            if (err instanceof UpstreamError && err.status === 404) return null;
            throw err;
        }
    });
    return value;
}

//how much of each currency one dollar is worth, CoinGecko gives all of them against bitcoin
export async function getRates(): Promise<Record<Currency, number>> {
    const { value } = await cached("rates", RATES_TTL, async () => {
        const { rates } = await request<{ rates: Record<string, { value: number }> }>("/exchange_rates");
        const perDollar = (code: string) => {
            const rate = rates[code]?.value / rates.usd?.value;
            if (!Number.isFinite(rate) || rate <= 0) throw new UpstreamError(`No exchange rate for ${code}`);
            return rate;
        };
        return { USD: 1, INR: perDollar("inr"), EUR: perDollar("eur"), GBP: perDollar("gbp") };
    });
    return value;
}

export async function getGlobalStats(): Promise<GlobalStats> {
    const { value } = await cached("global", GLOBAL_TTL, async () => {
        const { data } = await request<{ data: {
            total_market_cap: Record<string, number>;
            total_volume: Record<string, number>;
            market_cap_percentage: Record<string, number>;
            market_cap_change_percentage_24h_usd: number;
        } }>("/global");
        return {
            marketCap: data.total_market_cap.usd,
            marketCapChange24h: data.market_cap_change_percentage_24h_usd,
            volume24h: data.total_volume.usd,
            btcDominance: data.market_cap_percentage.btc,
            ethDominance: data.market_cap_percentage.eth,
        };
    });
    return value;
}

//for tests
//with onlyMemory it is like a restart
export function clearCoinCache({ onlyMemory = false } = {}) {
    cache.clear();
    if (!onlyMemory) clearStored();
    globalStore.__coinPauseUntil = 0;
}
