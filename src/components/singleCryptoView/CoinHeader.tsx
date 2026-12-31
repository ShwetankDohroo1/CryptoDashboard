import CoinLogo from "@/components/ui/coin-logo";
import LivePrice from "@/components/ui/live-price";
import PriceChange from "@/components/ui/price-change";
import { Coin } from "@/types";

//name and current price of the coin
const CoinHeader = ({ coin }: { coin: Coin }) => {
    const changes = [
        { label: "1h", value: coin.change1h },
        { label: "24h", value: coin.change24h },
        { label: "7d", value: coin.change7d },
    ];

    return (
        <div>
            <h1 className="flex items-center gap-3 text-xl font-semibold">
                <CoinLogo coin={coin} size={36} isFirst />
                <span>{coin.name} <span className="font-normal text-muted-foreground">{coin.symbol}</span></span>
            </h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-2">
                <p className="display text-4xl tabular-nums sm:text-[2.75rem]"><LivePrice value={coin.priceUsd} /></p>
                <ul className="flex gap-4 text-sm text-muted-foreground">
                    {changes.map(({ label, value }) => value !== null && <li key={label} className="inline-flex items-center gap-1.5">{label} <PriceChange value={value} /></li>)}
                </ul>
            </div>
        </div>
    );
};
export default CoinHeader;
