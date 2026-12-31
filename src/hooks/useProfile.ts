import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { Profile } from "@/types";

const KEY = ["profile"];

export const useProfile = () =>
    useQuery({ queryKey: KEY, queryFn: async () => (await api<{ profile: Profile }>("/me")).profile, staleTime: 60 * 1000 });

export const useUpdateProfile = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (values: { username: string; email: string }) => api<{ profile: Profile }>("/me", "PUT", values),
        onSuccess: ({ profile }) => queryClient.setQueryData(KEY, profile),
    });
};

export const useUploadAvatar = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (file: File) => {
            const form = new FormData();
            form.append("file", file);
            return api("/me/avatar", "POST", form);
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
    });
};

export const useCreateLinkCode = () => useMutation({ mutationFn: () => api<{ code: string; expiresAt: number }>("/me/link", "POST") });

//both of these change who the visitor is, so everything loaded so far belongs to someone else
export const useRedeemLinkCode = () => {
    const queryClient = useQueryClient();
    return useMutation({ mutationFn: (code: string) => api("/me/link/redeem", "POST", { code }), onSuccess: () => queryClient.invalidateQueries() });
};

export const useDeleteMe = () => {
    const queryClient = useQueryClient();
    return useMutation({ mutationFn: () => api("/me", "DELETE"), onSuccess: () => queryClient.invalidateQueries() });
};
