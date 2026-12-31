import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { CoinList } from "@/types";

const KEY = ["lists"];

export const useLists = () =>
    useQuery({ queryKey: KEY, queryFn: async () => (await api<{ lists: CoinList[] }>("/lists")).lists, staleTime: 60 * 1000 });

//all changes load the lists again before they count as done
const useListMutation = <T, R = unknown>(mutationFn: (input: T) => Promise<R>) => {
    const queryClient = useQueryClient();
    return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) });
};

const coinPath = ({ listId, coinId }: { listId: string; coinId: string }) => `/lists/${listId}/coins/${encodeURIComponent(coinId)}`;

export const useCreateList = () => useListMutation((list: { name: string; limit: number | null }) => api<{ list: CoinList }>("/lists", "POST", list));
export const useDeleteList = () => useListMutation((listId: string) => api(`/lists/${listId}`, "DELETE"));
export const useAddToList = () => useListMutation((input: { listId: string; coinId: string }) => api(coinPath(input), "PUT"));
export const useRemoveFromList = () => useListMutation((input: { listId: string; coinId: string }) => api(coinPath(input), "DELETE"));
