//logic behind the pages that needs no browser
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/backtest";
import { nearestIndex, thinOut, timeTicks, valueTicks } from "@/lib/chart";
import { axisLabels } from "@/lib/currency";
import { readSettings, writeSettings } from "@/lib/labSettings";
import { DEFAULT_SORT, nextSort, selectCoins } from "@/lib/sortCoins";
import { Coin } from "@/types";

const coin = (id: string, rank: number, change7d: number | null): Coin => ({
    id, rank, name: id, symbol: id.slice(0, 3).toUpperCase(), image: "", priceUsd: 1, supply: 1, maxSupply: null, marketCap: 100 - rank, fullyDiluted: null,
    volume24h: 1, high24h: null, low24h: null, change1h: null, change24h: 0, change7d, ath: null, athChange: null, athDate: null, sparkline: [],
});
const coins = [coin("bitcoin", 1, 2), coin("ethereum", 2, null), coin("solana", 3, -5), coin("cardano", 4, 9)];
const select = (options: Partial<Parameters<typeof selectCoins>[1]>) =>
    selectCoins(coins, { query: "", sort: DEFAULT_SORT, favorites: [], onlyFavorites: false, ...options }).map(({ id }) => id);

describe("axis labels", () => {
    it("are short for large amounts, and all of them different", () => {
        expect(axisLabels([9_000, 9_500, 10_000, 10_500], "USD")).toEqual(["$9K", "$9.5K", "$10K", "$10.5K"]);
        expect(axisLabels([99_500, 100_000, 100_500], "USD")).toEqual(["$99.5K", "$100K", "$100.5K"]);
        expect(axisLabels([46_998, 47_000, 47_002], "USD")).toEqual(["$46.998K", "$47K", "$47.002K"]);
        expect(axisLabels([1_300, 1_400], "USD")).toEqual(["$1,300", "$1,400"]);
        expect(axisLabels([0.9995, 1, 1.0005], "USD")).toEqual(["$0.9995", "$1.0000", "$1.0005"]);
    });
    it("count rupees in lakh and crore", () => {
        expect(axisLabels([9_750_000, 10_000_000, 10_250_000], "INR")).toEqual(["₹97.5L", "₹1Cr", "₹1.025Cr"]);
        expect(axisLabels([90_000, 100_000], "INR")).toEqual(["₹90K", "₹1L"]);
    });
});

describe("sorting and filtering the market", () => {
    it("puts favorites first only in the normal order", () => {
        expect(select({ favorites: ["solana"] })).toEqual(["solana", "bitcoin", "ethereum", "cardano"]);
        expect(select({ favorites: ["solana"], sort: { key: "change7d", isDescending: true } })).toEqual(["cardano", "bitcoin", "solana", "ethereum"]);
    });
    it("keeps coins without a value last in both directions", () => {
        expect(select({ sort: { key: "change7d", isDescending: false } }).at(-1)).toBe("ethereum");
        expect(select({ sort: { key: "change7d", isDescending: true } }).at(-1)).toBe("ethereum");
    });
    it("searches name and symbol, and can show favorites only", () => {
        expect(select({ query: " ETH " })).toEqual(["ethereum"]);
        expect(select({ query: "SOL", favorites: ["bitcoin"], onlyFavorites: true })).toEqual([]);
    });
    it("does not change the list it was given", () => {
        select({ sort: { key: "name", isDescending: true } });
        expect(coins.map(({ rank }) => rank)).toEqual([1, 2, 3, 4]);
    });
    it("starts numbers at the largest and turns around on the second click", () => {
        const first = nextSort(DEFAULT_SORT, "marketCap");
        expect(first).toEqual({ key: "marketCap", isDescending: true });
        expect(nextSort(first, "marketCap").isDescending).toBe(false);
        expect(nextSort(first, "name").isDescending).toBe(false);
    });
});

describe("Strategy Lab settings in the address", () => {
    it("come back the same after sharing", () => {
        const settings = { ...DEFAULT_SETTINGS, amount: 2500, feePercent: 0, dipPercent: 15 };
        expect(readSettings(new URLSearchParams(writeSettings("solana", settings)))).toEqual({ coinId: "solana", settings });
    });
    it("leave out what is not changed", () => {
        expect(writeSettings("bitcoin", DEFAULT_SETTINGS)).toBe("?coin=bitcoin");
    });
    it("ignore values that make no sense", () => {
        const params = new URLSearchParams("coin=../../etc&amount=-5&sipDays=abc&averageDays=1e9&feePercent=&dipPercent=Infinity");
        expect(readSettings(params)).toEqual({ coinId: "bitcoin", settings: DEFAULT_SETTINGS });
    });
});

describe("chart labels", () => {
    it("have round values around everything that is drawn", () => {
        expect(valueTicks(98_640, 105_480)).toEqual([98_000, 100_000, 102_000, 104_000, 106_000]);
        expect(valueTicks(0.04731, 0.04988)).toEqual([0.047, 0.048, 0.049, 0.05]);
        for (const [low, high] of [[1, 2], [0.1, 0.3], [-5, 12], [47_174, 47_175], [7, 7], [0, 0]]) {
            const ticks = valueTicks(low, high);
            expect(ticks[0]).toBeLessThanOrEqual(low);
            expect(ticks.at(-1)).toBeGreaterThanOrEqual(high);
            expect(ticks.length).toBeGreaterThan(2);
            expect(ticks.length).toBeLessThan(8);
        }
    });
    it("have months, midnights or full hours, and never too many", () => {
        const year = timeTicks(new Date(2025, 11, 23).getTime(), new Date(2026, 11, 23).getTime()).map((time) => new Date(time));
        expect(year.map((date) => date.getMonth())).toEqual([0, 2, 4, 6, 8, 10]);
        expect(year.every((date) => date.getDate() === 1)).toBe(true);
        const week = timeTicks(new Date(2026, 11, 16, 9, 30).getTime(), new Date(2026, 11, 23, 9, 30).getTime()).map((time) => new Date(time));
        expect(week.map((date) => date.getDate())).toEqual([17, 18, 19, 20, 21, 22, 23]);
        expect(week.every((date) => date.getHours() === 0)).toBe(true);
        const day = timeTicks(new Date(2026, 11, 22, 9, 30).getTime(), new Date(2026, 11, 23, 9, 30).getTime()).map((time) => new Date(time));
        expect(day.length).toBeLessThanOrEqual(8);
        expect(day.every((date) => date.getMinutes() === 0)).toBe(true);
    });
});

describe("chart points", () => {
    it("finds the closest one", () => {
        const times = [10, 20, 30];
        expect([-5, 10, 14, 16, 29, 99].map((time) => nearestIndex(times, time))).toEqual([0, 0, 0, 1, 2, 2]);
    });
    it("keeps the ends and the peak when there are too many", () => {
        const points = Array.from({ length: 2160 }, (_, i) => ({ time: i, price: i === 1234 ? 500 : 100 + Math.sin(i / 50) }));
        const thin = thinOut(points, 400);
        expect(thin).toHaveLength(400);
        expect([thin[0], thin.at(-1)]).toEqual([points[0], points.at(-1)]);
        expect(thin).toContainEqual({ time: 1234, price: 500 });
        expect(thin.every(({ time }, i) => i === 0 || time > thin[i - 1].time)).toBe(true);
        expect(thinOut(points.slice(0, 365), 400)).toHaveLength(365);
    });
});
