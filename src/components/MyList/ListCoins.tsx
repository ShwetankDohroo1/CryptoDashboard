import { X } from "lucide-react";
import { marketColumns } from "@/components/ListView/ListColumn";
import { Button } from "@/components/ui/button";
import DataTable, { Column } from "@/components/ui/data-table";
import StateMessage from "@/components/ui/state-message";
import { useCurrency } from "@/lib/currency";
import { SortKey } from "@/lib/sortCoins";
import { Coin, CoinList } from "@/types";

//the coins of one list, with the same columns as the market
export default function ListCoins({ list, onRemove }: { list: CoinList; onRemove: (coin: Coin) => void }) {
    const { formatCompact } = useCurrency();
    const missing = list.coinIds.length - list.coins.length;
    const columns: Column<Coin, SortKey>[] = [
        ...marketColumns(formatCompact),
        {
            id: "remove", header: <span className="sr-only">Remove</span>, className: "w-10 text-right last:pr-2 sm:last:pr-3",
            cell: (coin) => <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label={`Remove ${coin.name} from ${list.name}`} title="Remove from list" onClick={() => onRemove(coin)}><X /></Button>,
        },
    ];
    return (
        <>
            {list.coins.length > 0 && <DataTable columns={columns} rows={list.coins} getKey={({ id }) => id} isRowLink />}
            {list.coinIds.length === 0 && <StateMessage title="This list is empty" description="Open a coin and use its plus button to add it here." action={{ href: "/", label: "Browse coins" }} />}
            {missing > 0 && <p className="mt-3 text-sm text-muted-foreground">{missing === 1 ? "One coin" : `${missing} coins`} can&apos;t be shown because the price is missing right now.</p>}
        </>
    );
}
