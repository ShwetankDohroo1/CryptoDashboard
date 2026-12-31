import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { LoadedPortfolio, Portfolio, TradeType } from "@/types";

const KEY = ["portfolio"];

//cash, holdings and trades of this visitor. initial is what the server already put into the page
export const usePortfolio = (initial?: LoadedPortfolio) =>
    useQuery({
        queryKey: KEY,
        queryFn: () => api<Portfolio>("/portfolio"),
        initialData: initial?.portfolio,
        initialDataUpdatedAt: initial?.loadedAt,
        staleTime: 60 * 1000,
        refetchInterval: 60 * 1000,
    });

type Order = { type: TradeType; coinId: string; quantity: number; expectedPrice: number };

export const useTrade = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (order: Order) => api<{ quantity: number; price: number; total: number }>("/trades", "POST", order),
        //also after an error: the price may have changed
        onSettled: (_data, _error, { coinId }) => Promise.all([
            queryClient.invalidateQueries({ queryKey: KEY }),
            queryClient.invalidateQueries({ queryKey: ["coin", coinId] }),
        ]),
    });
};

export const useResetPortfolio = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => api("/portfolio/reset", "POST"),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
    });
};
