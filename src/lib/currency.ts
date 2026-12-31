import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { CURRENCIES, Currency } from "@/lib/currencies";
import { api } from "@/lib/http";

type Rates = Record<Currency, number>;

//last rates we received, used until the live ones are loaded
const RATES_KEY = "rates";
const LOCALES: Record<Currency, string> = { USD: "en-US", INR: "en-IN", EUR: "en-IE", GBP: "en-GB" };

const listeners = new Set<() => void>();

const readCurrency = (): Currency => {
    const saved = localStorage.getItem("currency");
    return CURRENCIES.find((currency) => currency === saved) ?? "USD";
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
};

const setCurrency = (currency: Currency) => {
    localStorage.setItem("currency", currency);
    listeners.forEach((listener) => listener());
};

const readSavedRates = (): Partial<Rates> => {
    try {
        return JSON.parse(localStorage.getItem(RATES_KEY) ?? "{}");
    }
    catch {
        return {};
    }
};

//how many decimals a number needs, at most 10
const decimalsOf = (value: number) => {
    let digits = 0;
    while (digits < 10 && Math.abs(value * 10 ** digits - Math.round(value * 10 ** digits)) > 1e-6) digits++;
    return digits;
};

//what K, M or L stand for. Rupees are counted in lakh and crore
const UNITS = [1e12, 1e9, 1e6, 1e3];
const RUPEE_UNITS = [1e7, 1e5, 1e3];

//the labels of a chart axis, only as detailed as the distance between two of them needs. They are in the given currency already
export const axisLabels = (ticks: number[], currency: Currency) => {
    const step = ticks[1] - ticks[0];
    const isLarge = Math.max(...ticks.map(Math.abs)) >= 10_000;
    return ticks.map((amount) => axisLabel(amount, step, isLarge, currency));
};

const axisLabel = (amount: number, step: number, isLarge: boolean, currency: Currency) => {
    const unit = (currency === "INR" ? RUPEE_UNITS : UNITS).find((size) => Math.abs(amount) >= size) ?? 1;
    const shortDigits = decimalsOf(step / unit);
    const isShort = isLarge && shortDigits <= 3;
    const digits = decimalsOf(step);
    //K and M are written like in the rest of the app, only lakh and crore need the Indian locale
    const locale = !isShort || (currency === "INR" && unit > 1e3) ? LOCALES[currency] : "en-US";
    return new Intl.NumberFormat(locale, {
        style: "currency", currency,
        ...(isShort ? { notation: "compact", maximumFractionDigits: shortDigits } : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
    }).format(amount);
};

const fetchRates = async () => {
    const { rates } = await api<{ rates: Rates }>("/rates");
    localStorage.setItem(RATES_KEY, JSON.stringify(rates));
    return rates;
};

//all prices are stored in USD, this hook is the only place that converts them
export const useCurrency = () => {
    const currency = useSyncExternalStore<Currency>(subscribe, readCurrency, () => "USD");

    const { data, isError } = useQuery({
        queryKey: ["rates"],
        queryFn: fetchRates,
        enabled: currency !== "USD",
        staleTime: 60 * 60 * 1000,
    });
    const liveRate = currency === "USD" ? 1 : data?.[currency] ?? readSavedRates()[currency];

    //without a rate we show dollars, never a wrong price
    const shown: Currency = liveRate ? currency : "USD";
    const rate = liveRate ?? 1;

    const format = (value: number, options: Intl.NumberFormatOptions, locale = LOCALES[shown]) =>
        new Intl.NumberFormat(locale, { style: "currency", currency: shown, ...options }).format(value * rate);

    //exact price, small coins keep their significant digits
    const formatPrice = (value: number) => {
        const amount = Math.abs(value * rate);
        return format(value, amount > 0 && amount < 1 ? { maximumSignificantDigits: 4 } : { maximumFractionDigits: 2 });
    };

    return {
        currency,
        setCurrency,
        //what is really shown, and how much of it one dollar is worth
        shown,
        rate,
        isRateUnavailable: !liveRate && isError,
        formatPrice,
        //amounts of money someone owns: always two decimals, and with a sign when it is a change
        formatMoney: (value: number, withSign = false) => format(value, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: withSign ? "exceptZero" : "auto" }),
        //for ticks that are in the shown currency already
        formatAxis: (ticks: number[]) => axisLabels(ticks, shown),
        //short form for big totals like market cap, always K/M/B/T because en-IN gives "LCr"
        formatCompact: (value: number) => format(value, { notation: "compact", maximumFractionDigits: 2 }, "en-US"),
    };
};
