"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useIsBrowser } from "@/hooks/useIsBrowser";

//offers notifications of the operating system, which are also seen while another tab is open
export default function NotificationCard() {
    const isBrowser = useIsBrowser();
    const [answer, setAnswer] = useState<NotificationPermission | null>(null);
    if (!isBrowser || !("Notification" in window)) return null;
    const permission = answer ?? Notification.permission;
    if (permission === "granted") return null;

    return (
        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
            <p className="text-muted-foreground">
                {permission === "denied" ? "Notifications are blocked. You can allow them in the settings of your browser." : "Get a notification even when you are looking at another tab."}
            </p>
            {permission === "default" && <Button size="sm" variant="secondary" onClick={() => Notification.requestPermission().then(setAnswer)}>Allow notifications</Button>}
        </div>
    );
}
