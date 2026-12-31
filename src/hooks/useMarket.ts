import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { CoinResponse, CoinsResponse, GlobalStats, PricePoint } from "@/types";

const MINUTE = 60 * 1000;

//the server asks CoinGecko at most once a minute for all visitors together, so asking more often brings nothing new.
//initial is what the server already put into the page, so that the first render has content and needs no request
export const useTopCoins = (initial?: CoinsResponse) =>
    useQuery({
        queryKey: ["coins"],
        queryFn: () => api<CoinsResponse>("/coins"),
        initialData: initial,
        initialDataUpdatedAt: initial?.updatedAt,
        staleTime: MINUTE,
        refetchInterval: MINUTE,
    });

export const useCoin = (coinId: string, initial?: CoinResponse) =>
    useQuery({
        queryKey: ["coin", coinId],
        queryFn: () => api<CoinResponse>(`/coins/${encodeURIComponent(coinId)}`),
        initialData: initial,
        initialDataUpdatedAt: initial?.updatedAt,
        staleTime: MINUTE,
        refetchInterval: MINUTE,
    });

type History = { points: PricePoint[]; updatedAt: number };

//while another range is loading, isPlaceholderData is true and the data is still the one of the range before
export const useCoinHistory = (coinId: string, range: string, initial?: History) =>
    useQuery({
        queryKey: ["coin-history", coinId, range],
        queryFn: async () => (await api<{ points: PricePoint[] }>(`/coins/${encodeURIComponent(coinId)}/history?range=${range}`)).points,
        initialData: initial?.points,
        initialDataUpdatedAt: initial?.updatedAt,
        placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === coinId ? previous : undefined),
        staleTime: 5 * MINUTE,
        refetchInterval: range === "1d" || range === "7d" ? 5 * MINUTE : false,
    });

export const useGlobalStats = (initial?: GlobalStats) =>
    useQuery({
        queryKey: ["global"],
        queryFn: async () => (await api<{ stats: GlobalStats }>("/global")).stats,
        initialData: initial,
        staleTime: 10 * MINUTE,
        refetchInterval: 10 * MINUTE,
    });
