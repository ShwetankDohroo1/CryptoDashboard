//currencies prices can be shown in, everything is stored in US dollars
export const CURRENCIES = ["USD", "INR", "EUR", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];
