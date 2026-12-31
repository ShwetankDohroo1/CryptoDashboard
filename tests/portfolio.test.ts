import { describe, expect, it } from "vitest";
import { applyTrade, ghostHistory, maxBuyQuantity, PastTrade, runGhosts, STARTING_CASH, TradeError, valueHistory } from "@/lib/portfolio";

const HOUR = 60 * 60 * 1000;

describe("applyTrade", () => {
    it("averages the price of several buys", () => {
        const first = applyTrade(1000, null, { type: "buy", quantity: 2, price: 100 });
        const second = applyTrade(first.cash, first.position, { type: "buy", quantity: 2, price: 200 });
        expect(second).toMatchObject({ cash: 400, position: { quantity: 4, cost: 600 }, profit: null });
    });

    it("keeps the average price and records the profit when selling a part", () => {
        const result = applyTrade(0, { quantity: 4, cost: 600 }, { type: "sell", quantity: 1, price: 250 });
        expect(result).toEqual({ cash: 250, position: { quantity: 3, cost: 450 }, total: 250, profit: 100 });
    });

    it("removes the position when everything is sold, without float leftovers", () => {
        const bought = applyTrade(1000, { quantity: 0.1, cost: 10 }, { type: "buy", quantity: 0.2, price: 100 });
        expect(bought.position?.quantity).toBe(0.3);
        expect(applyTrade(0, bought.position, { type: "sell", quantity: 0.3, price: 100 }).position).toBeNull();
    });

    it("refuses to spend more than the cash or sell more than is held", () => {
        expect(() => applyTrade(99, null, { type: "buy", quantity: 1, price: 100 })).toThrow(TradeError);
        expect(() => applyTrade(0, { quantity: 1, cost: 1 }, { type: "sell", quantity: 1.1, price: 1 })).toThrow("You only have 1 to sell");
        expect(() => applyTrade(0, null, { type: "sell", quantity: 1, price: 1 })).toThrow("You only have 0 to sell");
    });
});

describe("maxBuyQuantity", () => {
    it("always gives an amount that can really be bought", () => {
        for (const price of [47221, 0.00001234, 3.3333333, 0.07, 1]) {
            const quantity = maxBuyQuantity(STARTING_CASH, price);
            expect(quantity).toBeGreaterThan(0);
            expect(() => applyTrade(STARTING_CASH, null, { type: "buy", quantity, price })).not.toThrow();
        }
    });

    it("is 0 without cash or price", () => {
        expect(maxBuyQuantity(0, 10)).toBe(0);
        expect(maxBuyQuantity(10, 0)).toBe(0);
    });
});

describe("valueHistory", () => {
    const now = 1_000 * HOUR;
    const hourly = (coinId: string) => ({ a: [10, 20, 30, 40], b: [5, 5, 5, 5] })[coinId];

    it("undoes trades on the way back", () => {
        //bought 2 a for 30 each, 1.5 hours ago: 60 of the 100 cash went into them
        const history = valueHistory({
            cash: 40, holdings: [{ coinId: "a", quantity: 2 }],
            trades: [{ coinId: "a", type: "buy", quantity: 2, total: 60, createdAt: now - 1.5 * HOUR, btcPrice: 1 }],
            hourly, since: 0, now,
        });
        expect(history?.map(({ price }) => price)).toEqual([100, 100, 100, 120]);
        expect(history?.at(-1)?.time).toBe(now);
    });

    it("includes coins that have been sold completely", () => {
        const history = valueHistory({
            cash: 100, holdings: [], trades: [{ coinId: "a", type: "sell", quantity: 1, total: 40, createdAt: now - 0.5 * HOUR, btcPrice: 1 }],
            hourly, since: 0, now,
        });
        expect(history?.map(({ price }) => price)).toEqual([70, 80, 90, 100]);
    });

    it("starts when the portfolio did, and is null without prices", () => {
        const input = { cash: 0, holdings: [{ coinId: "b", quantity: 1 }], trades: [], hourly, now };
        expect(valueHistory({ ...input, since: now - HOUR })).toHaveLength(2);
        expect(valueHistory({ ...input, holdings: [{ coinId: "unknown", quantity: 1 }], since: 0 })).toBeNull();
    });
});

describe("runGhosts", () => {
    const trade = (values: Partial<PastTrade>): PastTrade => ({ coinId: "a", type: "buy", quantity: 1, total: 100, createdAt: 0, btcPrice: 50, ...values });

    it("puts the same money into bitcoin", () => {
        //100 dollars bought 2 bitcoin at 50, now worth 160
        const ghosts = runGhosts([trade({})], new Map([["a", 10], ["bitcoin", 80]]));
        expect(ghosts).toEqual({ bitcoin: STARTING_CASH - 100 + 160, neverSold: STARTING_CASH - 100 + 10 });
    });

    it("sells the same share of the bitcoin, and never sells for the other ghost", () => {
        const trades = [trade({ quantity: 4 }), trade({ type: "sell", quantity: 1, total: 500, createdAt: 1, btcPrice: 100 })];
        const ghosts = runGhosts(trades, new Map([["a", 30], ["bitcoin", 200]]));
        //2 bitcoin: a quarter sold at 100, the rest is worth 200 each
        expect(ghosts?.bitcoin).toBeCloseTo(STARTING_CASH - 100 + 50 + 1.5 * 200);
        expect(ghosts?.neverSold).toBeCloseTo(STARTING_CASH - 100 + 4 * 30);
    });

    it("doesn't let a ghost spend money it doesn't have", () => {
        //the user doubles everything and buys again, the ghosts never had that profit
        const trades = [
            trade({ total: STARTING_CASH }),
            trade({ type: "sell", total: 2 * STARTING_CASH, createdAt: 1 }),
            trade({ coinId: "b", total: 2 * STARTING_CASH, createdAt: 2 }),
        ];
        const ghosts = runGhosts(trades, new Map([["a", 1], ["b", 1], ["bitcoin", 50]]));
        expect(ghosts).toEqual({ bitcoin: STARTING_CASH, neverSold: 1 });
    });

    it("sorts the trades and is null when something is missing", () => {
        const trades = [trade({ type: "sell", createdAt: 1 }), trade({})];
        expect(runGhosts(trades, new Map([["a", 1], ["bitcoin", 50]]))?.bitcoin).toBe(STARTING_CASH);
        expect(runGhosts([], new Map([["bitcoin", 50]]))).toBeNull();
        expect(runGhosts([trade({ btcPrice: null })], new Map([["a", 1], ["bitcoin", 50]]))).toBeNull();
        expect(runGhosts([trade({})], new Map([["bitcoin", 50]]))).toBeNull();
    });
});

describe("ghostHistory", () => {
    const now = 100 * HOUR;
    const times = [3, 2, 1, 0].map((ago) => now - ago * HOUR);
    const series: Record<string, number[]> = { a: [10, 20, 30, 40], bitcoin: [100, 110, 120, 130] };
    const hourly = (coinId: string) => series[coinId];
    const trades: PastTrade[] = [
        { coinId: "a", type: "buy", quantity: 5, total: 100, createdAt: now - 2 * HOUR, btcPrice: 100 },
        { coinId: "a", type: "sell", quantity: 5, total: 150, createdAt: now - 1.5 * HOUR, btcPrice: 120 },
    ];

    it("follows both ghosts through every trade", () => {
        //one bitcoin for 100, sold for 120. The other ghost still has its 5 coins
        expect(ghostHistory(trades, times, hourly)).toEqual({
            bitcoin: [0, 10, 20, 20].map((gain) => STARTING_CASH + gain),
            neverSold: [0, 0, 50, 100].map((gain) => STARTING_CASH + gain),
        });
    });

    it("ends where the ghosts are now", () => {
        const history = ghostHistory(trades, times, hourly)!;
        expect({ bitcoin: history.bitcoin.at(-1), neverSold: history.neverSold.at(-1) }).toEqual(runGhosts(trades, new Map([["a", 40], ["bitcoin", 130]])));
    });

    it("is null when a price is missing or there is nothing to follow", () => {
        expect(ghostHistory([], times, hourly)).toBeNull();
        expect(ghostHistory(trades, [], hourly)).toBeNull();
        expect(ghostHistory([{ ...trades[0], coinId: "unknown" }], times, hourly)).toBeNull();
        expect(ghostHistory([{ ...trades[0], btcPrice: null }], times, hourly)).toBeNull();
    });
});
