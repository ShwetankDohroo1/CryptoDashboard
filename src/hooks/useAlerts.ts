import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "@/lib/http";
import { formatUsd } from "@/lib/formatUsd";
import { AlertCondition, AlertsResponse, PriceAlert } from "@/types";

const KEY = ["alerts"];

export const conditionText: Record<AlertCondition, string> = { "<=": "at or below", ">=": "at or above" };

function notify({ id, coin, condition, value }: PriceAlert) {
    if (!coin) return;
    const title = `${coin.name} is at ${formatUsd(coin.priceUsd)}`;
    const body = `Your alert: ${conditionText[condition]} ${formatUsd(value)}`;
    toast.success(`${title}. ${body}.`, { id, duration: 10_000 });
    if ("Notification" in window && Notification.permission === "granted") {
        try {
            new Notification(title, { body, tag: id, icon: "/icon.svg" });
        }
        //Chrome on Android only allows this from a service worker, the toast is enough there
        catch { /* ignored */ }
    }
}

//the server decides which alerts are met and reports each of them once, so telling the visitor belongs right here
const checkAlerts = async () => {
    const result = await api<AlertsResponse>("/alerts/check", "POST");
    result.triggered.forEach(notify);
    return result.alerts;
};

//used by AlertWatcher on every page, so alerts are checked each minute while the site is open in any tab
export const useAlerts = () =>
    useQuery({
        queryKey: KEY,
        queryFn: checkAlerts,
        staleTime: 30 * 1000,
        refetchInterval: ({ state }) => (state.data?.some((alert) => alert.isActive) ? 60 * 1000 : false),
        refetchIntervalInBackground: true,
    });

const useAlertMutation = <T,>(mutationFn: (input: T) => Promise<unknown>) => {
    const queryClient = useQueryClient();
    return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) });
};

export const useCreateAlert = () => useAlertMutation((alert: { coinId: string; condition: AlertCondition; value: number }) => api("/alerts", "POST", alert));
export const useDeleteAlert = () => useAlertMutation((id: string) => api(`/alerts/${id}`, "DELETE"));
export const useRestartAlert = () => useAlertMutation((id: string) => api(`/alerts/${id}`, "PUT"));
