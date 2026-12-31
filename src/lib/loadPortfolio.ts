//server only: the portfolio of a visitor, for the route handler and for the pages that already contain it
import { getQuotesIfAvailable } from "@/lib/coingecko";
import { getDb } from "@/lib/db";
import { ifQuick } from "@/lib/ifQuick";
import { ghostHistory, PastTrade, Position, runGhosts, STARTING_CASH, valueHistory } from "@/lib/portfolio";
import { currentUser, User } from "@/lib/session";
import { LoadedPortfolio, Portfolio, TradeType } from "@/types";

const SHOWN_TRADES = 100;
const WEEK = 7 * 24 * 60 * 60 * 1000;

//enough for the lines of a chart, and only half as much to download
const cents = (value: number) => Math.round(value * 100) / 100;

type TradeRow = { id: string; coin_id: string; type: TradeType; quantity: number; price: number; total: number; profit: number | null; btc_price: number | null; created_at: number };

//what the user owns, his latest trades and how all of it performed, with the time of the prices this is based on
export async function loadPortfolio(user: User | null, options?: { acceptAge?: number }): Promise<LoadedPortfolio> {
    if (!user) {
        const portfolio: Portfolio = { cash: STARTING_CASH, startingCash: STARTING_CASH, holdings: [], trades: [], tradeCount: 0, realizedProfit: 0, history: null, ghosts: null, ghostHistory: null };
        return { portfolio, loadedAt: Date.now() };
    }

    const db = getDb();
    const holdings = db.prepare("SELECT coin_id, quantity, cost FROM holdings WHERE user_id = ? ORDER BY cost DESC").all(user.id) as (Position & { coin_id: string })[];
    const rows = db.prepare("SELECT * FROM trades WHERE user_id = ? ORDER BY created_at DESC, rowid DESC").all(user.id) as TradeRow[];

    //every coin that was ever traded has a holding or a trade
    const quotes = await getQuotesIfAvailable(rows.length ? [...rows.map((row) => row.coin_id), "bitcoin"] : [], options);
    const prices = new Map<string, number>();
    //price of every hour of the last 7 days, ending with the current one
    const series = new Map<string, number[]>();
    for (const [coinId, { coin, hourly }] of quotes) {
        if (!coin.priceUsd) continue;
        prices.set(coinId, coin.priceUsd);
        if (hourly.length) series.set(coinId, [...hourly.slice(0, -1), coin.priceUsd]);
    }
    const hourly = (coinId: string) => series.get(coinId);
    const trades = rows.map((row): PastTrade => ({
        coinId: row.coin_id, type: row.type, quantity: row.quantity, total: row.total, createdAt: row.created_at, btcPrice: row.btc_price,
    }));

    const now = Date.now();
    const since = Math.max(user.portfolio_since, now - WEEK);
    const history = valueHistory({
        cash: user.cash,
        holdings: holdings.map((holding) => ({ coinId: holding.coin_id, quantity: holding.quantity })),
        trades: trades.filter((trade) => trade.createdAt >= since),
        hourly,
        since,
        now,
    });

    const ghostLines = ghostHistory(trades, history?.map(({ time }) => time) ?? [], hourly);

    const portfolio: Portfolio = {
        cash: user.cash,
        startingCash: STARTING_CASH,
        holdings: holdings.map(({ coin_id, quantity, cost }) => ({ coinId: coin_id, quantity, cost, coin: quotes.get(coin_id)?.coin ?? null })),
        trades: rows.slice(0, SHOWN_TRADES).map((row) => {
            const current = prices.get(row.coin_id);
            return {
                id: row.id, coinId: row.coin_id, type: row.type, quantity: row.quantity, price: row.price, total: row.total, profit: row.profit, createdAt: row.created_at,
                ifHeld: row.type === "sell" && current ? (current - row.price) * row.quantity : null,
            };
        }),
        tradeCount: rows.length,
        realizedProfit: rows.reduce((sum, row) => sum + (row.profit ?? 0), 0),
        history: history?.map(({ time, price }) => ({ time, price: cents(price) })) ?? null,
        ghosts: runGhosts(trades, prices),
        ghostHistory: ghostLines && { bitcoin: ghostLines.bitcoin.map(cents), neverSold: ghostLines.neverSold.map(cents) },
    };
    return { portfolio, loadedAt: Math.min(now, ...[...quotes.values()].map(({ fetchedAt }) => fetchedAt)) };
}

//for pages: the portfolio of whoever is asking for them, undefined when loading it fails or takes too long
export const loadMyPortfolio = () =>
    ifQuick(currentUser().then((user) => loadPortfolio(user, { acceptAge: Infinity })));
