import CoinLink from "@/components/ui/coin-link";
import CoinLogo from "@/components/ui/coin-logo";
import DataTable, { Column } from "@/components/ui/data-table";
import { tone } from "@/components/Portfolio/ghosts";
import { useCurrency } from "@/lib/currency";
import { formatPercent, formatQuantity } from "@/lib/formatUsd";
import { Holding } from "@/types";

type Props = {
    holdings: Holding[];
    //value of the whole portfolio with cash, null when a price is missing
    total: number | null;
};

const worth = ({ quantity, coin }: Holding) => quantity * (coin?.priceUsd ?? 0);

//what the user owns right now and how it performs at current prices. Phones show two lines per coin instead of seven columns
const HoldingsTable = ({ holdings, total }: Props) => {
    const { formatPrice, formatMoney } = useCurrency();

    const renderProfit = (holding: Holding) => {
        if (!holding.coin?.priceUsd) return "N/A";
        const profit = worth(holding) - holding.cost;
        return <span className={tone(profit)}><span className="font-medium">{formatMoney(profit, true)}</span> <span className="md:block md:text-xs">{formatPercent((profit / holding.cost) * 100)}</span></span>;
    };

    const columns: Column<Holding>[] = [
        {
            id: "coin", header: "Coin",
            cell: ({ coinId, coin, quantity }) => (
                <CoinLink coinId={coinId} className="flex items-center gap-3 rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                    {coin && <CoinLogo coin={coin} size={32} />}
                    <span className="min-w-0">
                        <span className="block max-w-32 truncate font-medium sm:max-w-44">{coin?.name ?? coinId}</span>
                        <span className="block text-xs text-muted-foreground md:hidden">{formatQuantity(quantity)} {coin?.symbol}</span>
                        <span className="block text-xs text-muted-foreground max-md:hidden">{coin?.symbol}</span>
                    </span>
                </CoinLink>
            ),
        },
        { id: "quantity", header: "Quantity", className: "text-right max-md:hidden", cell: ({ quantity }) => formatQuantity(quantity) },
        { id: "average", header: "Average buy price", className: "text-right max-lg:hidden", cell: ({ cost, quantity }) => formatPrice(cost / quantity) },
        { id: "price", header: "Price now", className: "text-right max-lg:hidden", cell: ({ coin }) => (coin?.priceUsd ? formatPrice(coin.priceUsd) : "N/A") },
        {
            id: "worth", header: "Worth", className: "text-right max-md:pr-5",
            cell: (holding) => (
                <>
                    <span className="block font-medium">{holding.coin?.priceUsd ? formatMoney(worth(holding)) : "N/A"}</span>
                    <span className="block text-xs md:hidden">{renderProfit(holding)}</span>
                </>
            ),
        },
        { id: "share", header: "Share", className: "text-right max-md:hidden", cell: (holding) => (holding.coin?.priceUsd && total ? `${((worth(holding) / total) * 100).toFixed(1)}%` : "N/A") },
        { id: "profit", header: "Profit or loss", className: "text-right max-md:hidden", cell: renderProfit },
    ];

    return <DataTable columns={columns} rows={[...holdings].sort((a, b) => worth(b) - worth(a))} getKey={({ coinId }) => coinId} isRowLink />;
};
export default HoldingsTable;
