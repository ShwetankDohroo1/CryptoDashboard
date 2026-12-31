import { DEFAULT_SETTINGS, LabSettings } from "@/lib/backtest";

//the settings of the Strategy Lab are kept in the address, so that a result can be shared or bookmarked
export type SettingInfo = { key: keyof LabSettings; label: string; unit: string; min: number; max: number; step: number };

export const SETTINGS: SettingInfo[] = [
    { key: "amount", label: "Money to invest", unit: "USD", min: 1, max: 1e9, step: 100 },
    { key: "sipDays", label: "SIP: days between buys", unit: "days", min: 1, max: 180, step: 1 },
    { key: "dipPercent", label: "Dip: buy after a fall of", unit: "%", min: 1, max: 90, step: 1 },
    { key: "averageDays", label: "Trend: days in the average", unit: "days", min: 2, max: 200, step: 1 },
    { key: "feePercent", label: "Fee per trade", unit: "%", min: 0, max: 10, step: 0.05 },
];

const COIN_ID = /^[a-z0-9][a-z0-9._-]{0,99}$/i;

//anything can be typed into an address, so values that make no sense are replaced by the default
export function readSettings(params: Pick<URLSearchParams, "get">): { coinId: string; settings: LabSettings } {
    const coin = params.get("coin") ?? "";
    const settings = { ...DEFAULT_SETTINGS };
    for (const { key, min, max } of SETTINGS) {
        const text = params.get(key);
        const value = Number(text);
        if (text?.trim() && Number.isFinite(value) && value >= min && value <= max) settings[key] = value;
    }
    return { coinId: COIN_ID.test(coin) ? coin : "bitcoin", settings };
}

//only what differs from the default, so that addresses stay short
export function writeSettings(coinId: string, settings: LabSettings): string {
    const params = new URLSearchParams({ coin: coinId });
    for (const { key } of SETTINGS) {
        if (settings[key] !== DEFAULT_SETTINGS[key]) params.set(key, String(settings[key]));
    }
    return `?${params}`;
}
