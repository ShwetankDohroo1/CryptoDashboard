import { Bell, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import CoinLink from "@/components/ui/coin-link";
import CoinLogo from "@/components/ui/coin-logo";
import { Column } from "@/components/ui/data-table";
import LivePrice from "@/components/ui/live-price";
import PriceChange from "@/components/ui/price-change";
import Sparkline from "@/components/ui/sparkline";
import { SortKey } from "@/lib/sortCoins";
import { Coin } from "@/types";

type FormatCompact = (value: number) => string;

type Actions = {
    formatCompact: FormatCompact;
    favorites: string[];
    toggleFavorite: (id: string) => void;
    addToList: (coin: Coin) => void;
    addAlert: (coin: Coin) => void;
};

//about as many rows as a large screen shows at once
const FIRST_ROWS = 10;

//market data columns, shared by the home list and the users own lists
export const marketColumns = (formatCompact: FormatCompact): Column<Coin, SortKey>[] => [
    { id: "rank", header: "#", sortKey: "rank", className: "w-10 text-right text-muted-foreground max-md:hidden", cell: ({ rank }) => rank },
    {
        id: "name", header: "Coin", sortKey: "name",
        cell: (coin, index) => (
            <CoinLink coinId={coin.id} className="flex items-center gap-3 rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                <CoinLogo coin={coin} size={32} isFirst={index < FIRST_ROWS} />
                <span className="min-w-0">
                    <span className="block max-w-24 truncate font-medium sm:max-w-44">{coin.name}</span>
                    <span className="block max-w-24 truncate text-xs text-muted-foreground">{coin.symbol}</span>
                </span>
            </CoinLink>
        ),
    },
    {
        id: "price", header: "Price", sortKey: "priceUsd", className: "text-right max-sm:pr-5",
        cell: ({ priceUsd, change24h }) => (
            <>
                <LivePrice value={priceUsd} className="block font-medium" />
                <PriceChange value={change24h} className="text-xs sm:hidden" />
            </>
        ),
    },
    { id: "1h", header: "1h", sortKey: "change1h", className: "text-right max-xl:hidden", cell: ({ change1h }) => <PriceChange value={change1h} /> },
    { id: "24h", header: "24h", sortKey: "change24h", className: "text-right max-sm:hidden", cell: ({ change24h }) => <PriceChange value={change24h} /> },
    { id: "7d", header: "7d", sortKey: "change7d", className: "text-right max-md:hidden", cell: ({ change7d }) => <PriceChange value={change7d} /> },
    { id: "marketCap", header: "Market cap", sortKey: "marketCap", className: "text-right max-md:hidden", cell: ({ marketCap }) => formatCompact(marketCap) },
    { id: "volume", header: "Volume (24h)", sortKey: "volume24h", className: "text-right max-lg:hidden", cell: ({ volume24h }) => formatCompact(volume24h) },
    { id: "sparkline", header: "Last 7 days", className: "text-right max-lg:hidden", cell: ({ sparkline }) => <Sparkline prices={sparkline} className="ml-auto" /> },
];

//the home list also has a star and buttons in every row. Phones have no room for the buttons, the page of the coin has them too
export const actionColumns = ({ formatCompact, favorites, toggleFavorite, addToList, addAlert }: Actions): Column<Coin, SortKey>[] => [
    {
        id: "favorite", header: <span className="sr-only">Favorite</span>, className: "w-10 max-sm:first:pl-1 sm:first:pl-3 pr-0 sm:pr-0",
        cell: ({ id, name }) => {
            const isFavorite = favorites.includes(id);
            return (
                <Button variant="ghost" size="icon" aria-label={`Favorite ${name}`} aria-pressed={isFavorite} onClick={() => toggleFavorite(id)}>
                    <Star className={isFavorite ? "fill-primary text-primary" : "text-muted-foreground"} />
                </Button>
            );
        },
    },
    ...marketColumns(formatCompact),
    {
        id: "actions", header: <span className="sr-only">Actions</span>, className: "text-right max-sm:hidden sm:last:pr-3",
        cell: (coin) => (
            <div className="flex justify-end text-muted-foreground">
                <Button variant="ghost" size="icon" aria-label={`Add ${coin.name} to a list`} title="Add to list" onClick={() => addToList(coin)}><Plus /></Button>
                <Button variant="ghost" size="icon" aria-label={`Set an alert for ${coin.name}`} title="Set alert" onClick={() => addAlert(coin)}><Bell /></Button>
            </div>
        ),
    },
];
