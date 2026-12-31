import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, errorMessage } from "@/lib/http";

const KEY = ["favorites"];
//where favorites were kept before they moved to the server
const OLD_KEY = "favorites";

const save = (coinId: string, isFavorite: boolean) => api(`/favorites/${encodeURIComponent(coinId)}`, isFavorite ? "PUT" : "DELETE");

//coins marked with a star. initial is what the server already put into the page
export const useFavorites = (initial?: string[]) => {
    const queryClient = useQueryClient();
    const { data } = useQuery({ queryKey: KEY, queryFn: async () => (await api<{ coinIds: string[] }>("/favorites")).coinIds, initialData: initial, staleTime: Infinity });

    //the star changes at once, and back if saving fails
    const { mutate } = useMutation({
        mutationFn: ({ coinId, isFavorite }: { coinId: string; isFavorite: boolean }) => save(coinId, isFavorite),
        onMutate: async ({ coinId, isFavorite }) => {
            await queryClient.cancelQueries({ queryKey: KEY });
            queryClient.setQueryData<string[]>(KEY, (ids = []) => (isFavorite ? [...ids, coinId] : ids.filter((id) => id !== coinId)));
        },
        onError: (err) => {
            toast.error(errorMessage(err));
            return queryClient.invalidateQueries({ queryKey: KEY });
        },
    });

    return {
        favorites: data ?? [],
        toggleFavorite: (coinId: string) => mutate({ coinId, isFavorite: !data?.includes(coinId) }),
    };
};

//moves favorites saved by the old version of the site, runs once per browser
export const useMoveOldFavorites = () => {
    const queryClient = useQueryClient();
    useEffect(() => {
        const saved = localStorage.getItem(OLD_KEY);
        if (!saved) return;
        localStorage.removeItem(OLD_KEY);
        localStorage.removeItem("fingerprintId");
        localStorage.removeItem("user_registered");
        const move = async () => {
            const entries = JSON.parse(saved) as [string, boolean][];
            //one after the other, the first one creates the user
            for (const [coinId, isFavorite] of entries) if (isFavorite) await save(coinId, true);
            await queryClient.invalidateQueries({ queryKey: KEY });
        };
        move().catch((err) => console.warn("Old favorites could not be moved:", err));
    }, [queryClient]);
};
