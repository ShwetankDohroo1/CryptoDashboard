"use client";
import toast from "react-hot-toast";
import AlertCard from "@/components/Alert/alert-card";
import AlertSkeletons from "@/components/Alert/alert-skeleton";
import NotificationCard from "@/components/Alert/NotificationCard";
import StateMessage from "@/components/ui/state-message";
import { useAlerts, useDeleteAlert, useRestartAlert } from "@/hooks/useAlerts";
import { errorMessage } from "@/lib/http";

export default function AlertsView() {
    const { data: alerts, isError, isFetching, refetch } = useAlerts();
    const remove = useDeleteAlert();
    const restart = useRestartAlert();

    if (!alerts && isError && !isFetching) {
        return <StateMessage title="Couldn't load your alerts" description="Something went wrong while loading them. Try again." onRetry={refetch} />;
    }
    if (!alerts) return <AlertSkeletons />;
    if (!alerts.length) {
        return <StateMessage title="No alerts yet" description="Open a coin and use its bell button to set a target price." action={{ href: "/", label: "Browse coins" }} />;
    }

    const onError = (err: unknown) => toast.error(errorMessage(err));
    return (
        <>
            <NotificationCard />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {alerts.map((alert) => (
                    <AlertCard key={alert.id} alert={alert}
                        onRemove={() => remove.mutate(alert.id, { onSuccess: () => toast.success("Alert removed"), onError })}
                        onRestart={() => restart.mutate(alert.id, { onError })} />
                ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">Prices are checked every minute while this site is open in a tab.</p>
        </>
    );
}
