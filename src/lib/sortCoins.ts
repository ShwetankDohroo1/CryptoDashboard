import { Coin } from "@/types";

export type SortKey = "rank" | "name" | "priceUsd" | "change1h" | "change24h" | "change7d" | "marketCap" | "volume24h";
export type Sort = { key: SortKey; isDescending: boolean };

export const DEFAULT_SORT: Sort = { key: "rank", isDescending: false };

//what a click on a column does: names start at A, numbers at the largest, a second click turns it around
export const nextSort = (current: Sort, key: SortKey): Sort =>
    current.key === key ? { key, isDescending: !current.isDescending } : { key, isDescending: key !== "name" && key !== "rank" };

type Options = { query: string; sort: Sort; favorites: string[]; onlyFavorites: boolean };

export function selectCoins(coins: Coin[], { query, sort, favorites, onlyFavorites }: Options): Coin[] {
    const text = query.trim().toLowerCase();
    const starred = new Set(favorites);
    const direction = sort.isDescending ? -1 : 1;

    return coins
        .filter((coin) => (!onlyFavorites || starred.has(coin.id)) && (coin.name.toLowerCase().includes(text) || coin.symbol.toLowerCase().includes(text)))
        .sort((a, b) => {
            //favorites come first in the normal order, but would be in the way when looking for the best or worst
            if (sort.key === "rank" && starred.has(a.id) !== starred.has(b.id)) return starred.has(a.id) ? -1 : 1;
            const [left, right] = [a[sort.key], b[sort.key]];
            //coins without a value are last in both directions
            if (left === null || right === null) return left === right ? 0 : left === null ? 1 : -1;
            return direction * (typeof left === "string" ? left.localeCompare(right as string) : left - (right as number));
        });
}
