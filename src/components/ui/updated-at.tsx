"use client";
import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { formatUpdatedAt } from "@/lib/formatUsd";
import { cn } from "@/lib/utils";

const OLD_AFTER = 10 * 60 * 1000;

//says how old the prices are, and warns when CoinGecko has been out of reach for a while.
//After a quiet hour a page can start with old prices, that is no problem yet while new ones are loading
export default function UpdatedAt({ time, isRefreshing, className }: { time: number; isRefreshing: boolean; className?: string }) {
    //the server doesn't know when the page is read, so the clock starts in the browser
    const [now, setNow] = useState<number | null>(null);
    useEffect(() => {
        const update = () => setNow(Date.now());
        const first = setTimeout(update);
        const timer = setInterval(update, 30 * 1000);
        return () => {
            clearTimeout(first);
            clearInterval(timer);
        };
    }, []);

    const isOld = !isRefreshing && now !== null && now - time > OLD_AFTER;
    return (
        <p className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", isOld && "text-loss", className)}>
            {isOld && <TriangleAlert aria-hidden className="size-3.5" />}
            {isOld ? "New prices can't be loaded right now. These are from " : "Prices from "}{formatUpdatedAt(time)}
        </p>
    );
}
