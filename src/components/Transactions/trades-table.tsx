import CoinLink from "@/components/ui/coin-link";
import DataTable, { Column } from "@/components/ui/data-table";
import LocalTime from "@/components/ui/local-time";
import { tone } from "@/components/Portfolio/ghosts";
import { useCurrency } from "@/lib/currency";
import { formatQuantity } from "@/lib/formatUsd";
import { Trade } from "@/types";

//every buy and sell, newest first. Phones show the total and the verdict below each other
const TradesTable = ({ trades }: { trades: Trade[] }) => {
    const { formatPrice, formatMoney } = useCurrency();

    //was this sale a good idea? Compares what it brought with what the coins are worth now
    const renderVerdict = ({ type, ifHeld }: Trade) => {
        if (type === "buy" || ifHeld === null) return null;
        if (Math.abs(ifHeld) < 0.01) return "No difference";
        return ifHeld > 0
            ? <span className="text-loss">Too early, missed {formatMoney(ifHeld)}</span>
            : <span className="text-gain">Good call, saved {formatMoney(-ifHeld)}</span>;
    };

    const columns: Column<Trade>[] = [
        {
            id: "trade", header: "Trade",
            cell: ({ type, coinId, createdAt }) => (
                <>
                    {type === "buy" ? "Bought" : "Sold"} <CoinLink coinId={coinId} className="rounded-sm font-medium capitalize outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{coinId.replaceAll("-", " ")}</CoinLink>
                    <span className="block text-xs text-muted-foreground"><LocalTime time={createdAt} /></span>
                </>
            ),
        },
        { id: "quantity", header: "Quantity", className: "text-right max-md:hidden", cell: ({ quantity }) => formatQuantity(quantity) },
        { id: "price", header: "Price", className: "text-right max-md:hidden", cell: ({ price }) => formatPrice(price) },
        {
            id: "total", header: "Total", className: "text-right max-md:whitespace-normal max-md:pr-5",
            cell: (trade) => (
                <>
                    <span className="font-medium">{formatMoney(trade.total)}</span>
                    <span className="block text-xs text-muted-foreground md:hidden">{renderVerdict(trade)}</span>
                </>
            ),
        },
        { id: "profit", header: "Profit or loss", className: "text-right max-lg:hidden", cell: ({ profit }) => (profit === null ? <span className="text-muted-foreground">–</span> : <span className={`font-medium ${tone(profit)}`}>{formatMoney(profit, true)}</span>) },
        { id: "verdict", header: "Compared with holding", className: "text-right max-md:hidden", cell: (trade) => renderVerdict(trade) ?? <span className="text-muted-foreground">–</span> },
    ];

    return <DataTable columns={columns} rows={trades} getKey={({ id }) => id} />;
};
export default TradesTable;
