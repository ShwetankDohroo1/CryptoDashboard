"use client";
import { useIsBrowser } from "@/hooks/useIsBrowser";

//date and time where the visitor is. The server doesn't know that, so its HTML only keeps the line free
export default function LocalTime({ time }: { time: number }) {
    const isBrowser = useIsBrowser();
    return <time dateTime={new Date(time).toISOString()}>{isBrowser ? new Date(time).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : " "}</time>;
}
