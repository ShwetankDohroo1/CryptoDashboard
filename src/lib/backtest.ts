//the Strategy Lab: replays simple investing strategies on past daily prices. Only pure functions, runs in the browser
import { PricePoint } from "@/types";

export type StrategyId = "lump" | "sip" | "dip" | "trend";

export type LabSettings = {
    //money each strategy starts with
    amount: number;
    //charged on every buy and sell
    feePercent: number;
    //sip: days between two buys
    sipDays: number;
    //dip: how far the price has to fall before the next buy
    dipPercent: number;
    //trend: days in the moving average
    averageDays: number;
};

export const DEFAULT_SETTINGS: LabSettings = { amount: 1000, feePercent: 0.1, sipDays: 30, dipPercent: 10, averageDays: 20 };

//dip invests in this many equal parts
const DIP_PARTS = 5;
const DAY = 24 * 60 * 60 * 1000;

export type BacktestResult = {
    id: StrategyId;
    //value of cash and coins on each day
    curve: PricePoint[];
    finalValue: number;
    returnPercent: number;
    //the deepest fall from an earlier high, as a positive percentage
    maxDrawdown: number;
    tradeCount: number;
    //share of the days on which at least part of the money was invested, 0 to 100
    timeInMarket: number;
    //see luckTest, null for strategies that don't try to pick good moments
    luck: number | null;
};

//one price per UTC day, the last one of that day
export function toDaily(points: PricePoint[]): PricePoint[] {
    const days = new Map<number, PricePoint>();
    for (const point of points) {
        if (point.price > 0) days.set(Math.floor(point.time / DAY), point);
    }
    return [...days.values()];
}

type State = { cash: number; coins: number };

//what to do today: spend this much cash, sell everything, or nothing. Strategies only get to see prices up to
//yesterday, acting on a price that wasn't known yet is the classic way to make a backtest look too good
type Strategy = (past: number[], day: number, state: State) => { buy: number } | "sell" | null;

function createStrategy(id: StrategyId, settings: LabSettings, days: number): Strategy {
    const { amount } = settings;
    switch (id) {
        case "lump":
            return (_past, day) => (day === 0 ? { buy: amount } : null);
        case "sip": {
            const every = Math.max(1, Math.round(settings.sipDays));
            const part = amount / Math.ceil(days / every);
            return (_past, day) => (day % every === 0 ? { buy: part } : null);
        }
        case "dip": {
            let high = 0;
            return (past, _day, state) => {
                const yesterday = past.at(-1);
                if (yesterday === undefined) return null;
                high = Math.max(high, yesterday);
                if (state.cash < 1e-9 || yesterday > high * (1 - settings.dipPercent / 100)) return null;
                //the next dip is measured from here
                high = yesterday;
                return { buy: amount / DIP_PARTS };
            };
        }
        case "trend": {
            const length = Math.max(2, Math.round(settings.averageDays));
            return (past, _day, state) => {
                if (past.length < length) return null;
                const average = past.slice(-length).reduce((sum, price) => sum + price, 0) / length;
                const isRising = past.at(-1)! > average;
                if (isRising && state.coins === 0) return { buy: state.cash };
                return !isRising && state.coins > 0 ? "sell" : null;
            };
        }
    }
}

export function runBacktest(id: StrategyId, daily: PricePoint[], settings: LabSettings): BacktestResult {
    const keep = 1 - settings.feePercent / 100;
    const strategy = createStrategy(id, settings, daily.length);
    const state: State = { cash: settings.amount, coins: 0 };
    const past: number[] = [];
    const curve: PricePoint[] = [];
    //share of the money that is invested from each day to the next
    const exposure: number[] = [];
    let tradeCount = 0;

    daily.forEach(({ time, price }, day) => {
        const action = strategy(past, day, state);
        if (action === "sell") {
            state.cash += state.coins * price * keep;
            state.coins = 0;
            tradeCount++;
        }
        else if (action) {
            const spent = Math.min(action.buy, state.cash);
            if (spent > 0) {
                state.cash -= spent;
                state.coins += (spent * keep) / price;
                tradeCount++;
            }
        }
        const value = state.cash + state.coins * price;
        curve.push({ time, price: value });
        exposure.push((state.coins * price) / value);
        past.push(price);
    });

    const finalValue = curve.at(-1)?.price ?? settings.amount;
    //nothing can be earned after the last day
    const invested = exposure.slice(0, -1);
    return {
        id,
        curve,
        finalValue,
        returnPercent: (finalValue / settings.amount - 1) * 100,
        maxDrawdown: maxDrawdown(curve.map(({ price }) => price)),
        tradeCount,
        timeInMarket: invested.length ? (invested.filter((share) => share > 0).length / invested.length) * 100 : 0,
        luck: id === "dip" || id === "trend" ? luckTest(past, invested) : null,
    };
}

export function maxDrawdown(values: number[]): number {
    let high = 0;
    let deepest = 0;
    for (const value of values) {
        high = Math.max(high, value);
        if (high > 0) deepest = Math.max(deepest, 1 - value / high);
    }
    return deepest * 100;
}

//was it skill or luck? Keeps the strategy's exact pattern of being in and out of the market, but starts it on every
//other day of the period (wrapping around at the end), and returns how many percent of those it beats.
//Around 50 means that the chosen moments were no better than random ones. This is a circular shift permutation test:
//it needs no random numbers, so the same settings always give the same answer. Fees are left out, they'd be the same.
export function luckTest(prices: number[], exposure: number[]): number | null {
    const days = exposure.length;
    if (days < 30 || exposure.every((share) => share === exposure[0])) return null;
    const changes = exposure.map((_, day) => prices[day + 1] / prices[day] - 1);
    const outcome = (shift: number) => changes.reduce((value, change, day) => value * (1 + exposure[(day + shift) % days] * change), 1);

    const actual = outcome(0);
    let beaten = 0;
    for (let shift = 1; shift < days; shift++) {
        const other = outcome(shift);
        //float noise must not decide a tie
        if (Math.abs(actual - other) < 1e-9) beaten += 0.5;
        else if (actual > other) beaten++;
    }
    return (beaten / (days - 1)) * 100;
}
