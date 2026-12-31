"use client";
import { useState } from "react";
import { Bell, Plus, Star } from "lucide-react";
import { AddToListDialog, AlertDialog } from "@/components/DialogBoxs";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/useFavorites";
import { Coin } from "@/types";

//star, list and alert buttons of one coin
export default function CoinActions({ coin }: { coin: Coin }) {
    const { favorites, toggleFavorite } = useFavorites();
    const [open, setOpen] = useState<"list" | "alert" | null>(null);
    const isFavorite = favorites.includes(coin.id);
    return (
        <div className="flex gap-1">
            <Button variant="ghost" size="icon" aria-label={`Favorite ${coin.name}`} title="Favorite" aria-pressed={isFavorite} onClick={() => toggleFavorite(coin.id)}>
                <Star className={isFavorite ? "fill-primary text-primary" : ""} />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Add ${coin.name} to a list`} title="Add to list" onClick={() => setOpen("list")}><Plus /></Button>
            <Button variant="ghost" size="icon" aria-label={`Set an alert for ${coin.name}`} title="Set alert" onClick={() => setOpen("alert")}><Bell /></Button>
            <AddToListDialog coin={open === "list" ? coin : null} onClose={() => setOpen(null)} />
            <AlertDialog coin={open === "alert" ? coin : null} onClose={() => setOpen(null)} />
        </div>
    );
}
