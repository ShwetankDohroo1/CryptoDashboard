//the rules of simulated trading. Only pure functions, so that they are easy to test
import { GhostHistory, Ghosts, PricePoint, TradeType } from "@/types";

export const STARTING_CASH = 100_000;
const HOUR = 60 * 60 * 1000;

//coins are traded in steps of 0.00000001, this also removes float noise like 0.30000000000000004
export const roundQuantity = (value: number) => Number(value.toFixed(8));

//the most coins the cash can pay for
export function maxBuyQuantity(cash: number, price: number): number {
    if (!(cash > 0) || !(price > 0)) return 0;
    return Math.floor((cash / price) * 1e8) / 1e8;
}

export class TradeError extends Error { }

export type Position = { quantity: number; cost: number };

type Order = { type: TradeType; quantity: number; price: number };

//position is null when everything was sold
type Outcome = { cash: number; position: Position | null; total: number; profit: number | null };

const formatNumber = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 8 });

export function applyTrade(cash: number, position: Position | null, { type, quantity, price }: Order): Outcome {
    let total = quantity * price;
    if (type === "buy") {
        //spending all cash on a very cheap coin can end up a rounding error above it
        if (total > cash && total <= cash * (1 + 1e-9)) total = cash;
        if (total > cash) throw new TradeError(`That costs $${formatNumber(Number(total.toFixed(2)))}, but you only have $${formatNumber(Number(cash.toFixed(2)))} in cash`);
        return {
            cash: cash - total,
            position: { quantity: roundQuantity((position?.quantity ?? 0) + quantity), cost: (position?.cost ?? 0) + total },
            total,
            profit: null,
        };
    }
    if (!position || quantity > position.quantity) {
        throw new TradeError(`You only have ${formatNumber(position?.quantity ?? 0)} to sell`);
    }
    //the average buy price of what is left stays the same
    const averagePrice = position.cost / position.quantity;
    const left = roundQuantity(position.quantity - quantity);
    return {
        cash: cash + total,
        position: left > 0 ? { quantity: left, cost: averagePrice * left } : null,
        total,
        profit: (price - averagePrice) * quantity,
    };
}

export type PastTrade = { coinId: string; type: TradeType; quantity: number; total: number; createdAt: number; btcPrice: number | null };

type HistoryInput = {
    cash: number;
    holdings: { coinId: string; quantity: number }[];
    //every trade since the first point that is asked for
    trades: PastTrade[];
    //price of each hour, the last one is the current price
    hourly: (coinId: string) => number[] | undefined;
    since: number;
    now: number;
};

//what cash and coins were worth at every hour, found by undoing the trades one by one from now backwards
export function valueHistory({ cash, holdings, trades, hourly, since, now }: HistoryInput): PricePoint[] | null {
    const quantities = new Map(holdings.map(({ coinId, quantity }) => [coinId, quantity]));
    for (const { coinId } of trades) if (!quantities.has(coinId)) quantities.set(coinId, 0);

    const series = new Map<string, number[]>();
    let hours = Infinity;
    for (const coinId of quantities.keys()) {
        const prices = hourly(coinId);
        if (!prices?.length) return null;
        series.set(coinId, prices);
        hours = Math.min(hours, prices.length);
    }
    if (hours === Infinity) return null;

    const newestFirst = [...trades].sort((a, b) => b.createdAt - a.createdAt);
    const points: PricePoint[] = [];
    let undone = 0;
    for (let hour = 0; hour < hours; hour++) {
        const time = now - hour * HOUR;
        if (time < since) break;
        for (; undone < newestFirst.length && newestFirst[undone].createdAt > time; undone++) {
            const trade = newestFirst[undone];
            const sign = trade.type === "buy" ? 1 : -1;
            cash += sign * trade.total;
            quantities.set(trade.coinId, quantities.get(trade.coinId)! - sign * trade.quantity);
        }
        let price = cash;
        for (const [coinId, quantity] of quantities) {
            const prices = series.get(coinId)!;
            price += quantity * prices[prices.length - 1 - hour];
        }
        points.push({ time, price });
    }
    return points.reverse();
}

//replays every trade with one thing changed, to show what that decision was worth
//
//  bitcoin:   each buy goes into bitcoin instead, and each sale sells the same share of that bitcoin.
//             The moments and the sizes are the same, so the difference is only which coins were picked.
//  neverSold: the same buys, but sales are skipped. The difference is what selling was worth.
//
//A ghost can run out of cash where the user did not, it then buys for whatever it has left.
function createGhosts() {
    const owned = new Map<string, number>();
    let bitcoinCash = STARTING_CASH;
    //bitcoin bought in place of each coin
    const bitcoinFor = new Map<string, number>();
    let keeperCash = STARTING_CASH;
    const kept = new Map<string, number>();

    return {
        //the trades have to come oldest first
        replay({ coinId, type, quantity, total }: PastTrade, btcPrice: number) {
            const before = owned.get(coinId) ?? 0;
            const replaced = bitcoinFor.get(coinId) ?? 0;

            if (type === "buy") {
                owned.set(coinId, before + quantity);

                const spent = Math.min(total, bitcoinCash);
                bitcoinCash -= spent;
                bitcoinFor.set(coinId, replaced + spent / btcPrice);

                const paid = Math.min(total, keeperCash);
                keeperCash -= paid;
                kept.set(coinId, (kept.get(coinId) ?? 0) + quantity * (paid / total));
            }
            else {
                const share = before > 0 ? Math.min(1, quantity / before) : 1;
                owned.set(coinId, Math.max(0, before - quantity));
                bitcoinCash += replaced * share * btcPrice;
                bitcoinFor.set(coinId, replaced * (1 - share));
            }
        },
        //null when a price that is needed is missing
        worth(priceOf: (coinId: string) => number | undefined): Ghosts | null {
            const bitcoinPrice = priceOf("bitcoin");
            if (!bitcoinPrice) return null;
            let neverSold = keeperCash;
            for (const [coinId, quantity] of kept) {
                const price = priceOf(coinId);
                if (price === undefined) return null;
                neverSold += quantity * price;
            }
            const bitcoins = [...bitcoinFor.values()].reduce((sum, amount) => sum + amount, 0);
            return { bitcoin: bitcoinCash + bitcoins * bitcoinPrice, neverSold };
        },
    };
}

type Replayable = PastTrade & { btcPrice: number };

//null when there is nothing to replay, or when the bitcoin price of a trade is not known
function toReplay(trades: PastTrade[]): Replayable[] | null {
    if (!trades.length || !trades.every((trade): trade is Replayable => !!trade.btcPrice)) return null;
    return [...trades].sort((a, b) => a.createdAt - b.createdAt);
}

//what the ghosts are worth now
export function runGhosts(trades: PastTrade[], prices: Map<string, number>): Ghosts | null {
    const oldestFirst = toReplay(trades);
    if (!oldestFirst) return null;
    const ghosts = createGhosts();
    for (const trade of oldestFirst) ghosts.replay(trade, trade.btcPrice);
    return ghosts.worth((coinId) => prices.get(coinId));
}

//what the ghosts were worth at each of these times, which are one hour apart. The last one belongs to the last price of every coin
export function ghostHistory(trades: PastTrade[], times: number[], hourly: (coinId: string) => number[] | undefined): GhostHistory | null {
    const oldestFirst = toReplay(trades);
    if (!oldestFirst || !times.length) return null;
    const ghosts = createGhosts();
    const history: GhostHistory = { bitcoin: [], neverSold: [] };
    let replayed = 0;
    for (const [i, time] of times.entries()) {
        for (; replayed < oldestFirst.length && oldestFirst[replayed].createdAt <= time; replayed++) ghosts.replay(oldestFirst[replayed], oldestFirst[replayed].btcPrice);
        const worth = ghosts.worth((coinId) => hourly(coinId)?.at(i - times.length));
        if (!worth) return null;
        history.bitcoin.push(worth.bitcoin);
        history.neverSold.push(worth.neverSold);
    }
    return history;
}
