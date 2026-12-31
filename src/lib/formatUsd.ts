//fixed US dollar formatting for server-rendered text, which can't know the visitor's currency choice
export const formatUsd = (value: number, compact = false) =>
    new Intl.NumberFormat("en-US", {
        style: "currency", currency: "USD",
        ...(compact ? { notation: "compact", maximumFractionDigits: 2 } : { maximumSignificantDigits: 6 }),
    }).format(value);

//large plain numbers, like the supply of a coin
export const formatAmount = (value: number) =>
    new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value);

//how many coins someone owns, never in the e-7 form. Large amounts need fewer decimals
export const formatQuantity = (value: number) =>
    value.toLocaleString("en-US", { maximumFractionDigits: value < 1 ? 8 : Math.max(2, 8 - Math.trunc(value).toString().length) });

export const formatPercent = (value: number, digits = 2) => `${value > 0 ? "+" : ""}${value.toFixed(digits)}%`;

//shown next to server-rendered prices, in UTC so that it reads the same everywhere
export const formatUpdatedAt = (time: number) =>
    new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(time) + " UTC";
