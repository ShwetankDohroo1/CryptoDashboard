"use client";
import { useAlerts } from "@/hooks/useAlerts";
import { useMoveOldFavorites } from "@/hooks/useFavorites";

//work that goes on in the background of every page
export default function AlertWatcher() {
    useAlerts();
    useMoveOldFavorites();
    return null;
}
