//market data of one coin, prices are always in US dollars
export type Coin = {
    id: string;
    rank: number;
    name: string;
    symbol: string;
    image: string | null;
    priceUsd: number;
    supply: number;
    maxSupply: number | null;
    marketCap: number;
    fullyDiluted: number | null;
    volume24h: number;
    high24h: number | null;
    low24h: number | null;
    change1h: number | null;
    change24h: number;
    change7d: number | null;
    ath: number | null;
    athChange: number | null;
    athDate: string | null;
    //a few prices from the last 7 days, oldest first, for the small charts
    sparkline: number[];
};

//updatedAt is when CoinGecko was asked, not when the response was sent
export type CoinsResponse = { coins: Coin[]; updatedAt: number };
export type CoinResponse = { coin: Coin; updatedAt: number };

export type GlobalStats = {
    marketCap: number;
    marketCapChange24h: number;
    volume24h: number;
    btcDominance: number;
    ethDominance: number;
};

export type PricePoint = { time: number; price: number };

export type TradeType = "buy" | "sell";

export type Trade = {
    id: string;
    coinId: string;
    type: TradeType;
    quantity: number;
    price: number;
    total: number;
    //realized profit, only for sells
    profit: number | null;
    createdAt: number;
    //only for sells: how much more (or less) the coins are worth now than what they were sold for
    ifHeld: number | null;
};

//cost is what the held coins were bought for, coin is null when its price could not be loaded
export type Holding = {
    coinId: string;
    quantity: number;
    cost: number;
    coin: Coin | null;
};

export type Portfolio = {
    cash: number;
    startingCash: number;
    holdings: Holding[];
    //the newest trades, tradeCount is how many there are in total
    trades: Trade[];
    tradeCount: number;
    realizedProfit: number;
    //value of cash and coins over the last 7 days, null when a price series is missing
    history: PricePoint[] | null;
    //null when a price that is needed for them is missing, or when there are no trades
    ghosts: Ghosts | null;
    //the ghosts at the times of history, null when one of the two can't be worked out
    ghostHistory: GhostHistory | null;
};

//a portfolio that is already part of the page
export type LoadedPortfolio = { portfolio: Portfolio; loadedAt: number };

//what the same money would be worth now if one thing had been done differently
export type Ghosts = {
    //every buy went into bitcoin instead, at the same moments
    bitcoin: number;
    //the same buys, but nothing was ever sold
    neverSold: number;
};

export type GhostHistory = { bitcoin: number[]; neverSold: number[] };

export type AlertCondition = "<=" | ">=";

export type PriceAlert = {
    id: string;
    coinId: string;
    condition: AlertCondition;
    value: number;
    isActive: boolean;
    createdAt: number;
    triggeredAt: number | null;
    coin: Coin | null;
};

export type AlertsResponse = {
    alerts: PriceAlert[];
    //alerts this very request found to be met, they are inactive from now on
    triggered: PriceAlert[];
};

export type CoinList = {
    id: string;
    name: string;
    limit: number | null;
    coinIds: string[];
    //in the same order as coinIds, without the ones that could not be loaded
    coins: Coin[];
};

export type Profile = {
    username: string;
    email: string;
    avatarUrl: string | null;
    createdAt: number | null;
};
