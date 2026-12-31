import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, luckTest, maxDrawdown, runBacktest, toDaily } from "@/lib/backtest";

const DAY = 24 * 60 * 60 * 1000;
const series = (prices: number[]) => prices.map((price, day) => ({ time: day * DAY, price }));
const settings = { ...DEFAULT_SETTINGS, amount: 1000, feePercent: 0 };

describe("runBacktest", () => {
    it("lump sum follows the price", () => {
        const result = runBacktest("lump", series([100, 50, 150]), settings);
        expect(result).toMatchObject({ finalValue: 1500, returnPercent: 50, maxDrawdown: 50, tradeCount: 1, timeInMarket: 100, luck: null });
    });

    it("takes the fee from every trade", () => {
        expect(runBacktest("lump", series([100, 100]), { ...settings, feePercent: 1 }).finalValue).toBeCloseTo(990);
    });

    it("sip spends everything in equal parts", () => {
        //500 at 100 and 500 at 50 are 15 coins
        const result = runBacktest("sip", series([100, 100, 50, 50]), { ...settings, sipDays: 2 });
        expect(result).toMatchObject({ finalValue: 750, tradeCount: 2 });
    });

    it("dip buys one part after each fall, on the day after it", () => {
        const result = runBacktest("dip", series([100, 89, 80, 80, 80]), { ...settings, dipPercent: 10 });
        //the fall to 89 is seen on day 1, so the buy happens at 80. The one to 80 is measured from 89 and buys again
        expect(result.tradeCount).toBe(2);
        expect(result.finalValue).toBeCloseTo(1000);
    });

    it("trend can't profit from a jump it could not have known about", () => {
        const result = runBacktest("trend", series([100, 100, 100, 200, 200, 200]), { ...settings, averageDays: 2 });
        expect(result.finalValue).toBeCloseTo(1000);
    });

    it("trend gets out when the price falls below its average", () => {
        const result = runBacktest("trend", series([10, 11, 12, 13, 14, 9, 8, 4, 2]), { ...settings, averageDays: 2 });
        //in at 12, sees the fall to 9 and is out at 8
        expect(result.tradeCount).toBe(2);
        expect(result.finalValue).toBeCloseTo((1000 / 12) * 8);
    });

    it("never creates or loses money when the price doesn't move", () => {
        for (const id of ["lump", "sip", "dip", "trend"] as const) {
            expect(runBacktest(id, series(Array(100).fill(7)), settings).finalValue).toBeCloseTo(1000);
        }
    });
});

describe("luckTest", () => {
    //flat, except for ten days in a row that each gain 5%
    const prices = Array.from({ length: 101 }, (_, day) => 100 * 1.05 ** Math.min(10, Math.max(0, day - 40)));

    it("is close to 100 for perfect timing and close to 0 for the worst", () => {
        const inside = Array.from({ length: 100 }, (_, day) => (day >= 40 && day < 50 ? 1 : 0));
        expect(luckTest(prices, inside)).toBe(100);
        expect(luckTest(prices, inside.map((share) => 1 - share))).toBe(0);
    });

    it("is about 50 when the timing doesn't matter", () => {
        const flat = Array(101).fill(100);
        expect(luckTest(flat, Array.from({ length: 100 }, (_, day) => day % 2))).toBe(50);
    });

    it("is null when there is nothing to compare", () => {
        expect(luckTest(prices, Array(100).fill(1))).toBeNull();
        expect(luckTest([1, 2, 3], [0, 1])).toBeNull();
    });
});

it("maxDrawdown finds the deepest fall, not the last one", () => {
    expect(maxDrawdown([100, 40, 200, 150])).toBe(60);
    expect(maxDrawdown([1, 2, 3])).toBe(0);
    expect(maxDrawdown([])).toBe(0);
});

it("toDaily keeps the last valid price of each day", () => {
    const points = [{ time: 0, price: 1 }, { time: 5, price: 2 }, { time: DAY, price: 0 }, { time: DAY + 1, price: 3 }];
    expect(toDaily(points).map(({ price }) => price)).toEqual([2, 3]);
});
