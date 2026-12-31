import CoinLink from "@/components/ui/coin-link";
import CoinLogo from "@/components/ui/coin-logo";
import LivePrice from "@/components/ui/live-price";
import PriceChange from "@/components/ui/price-change";
import Sparkline from "@/components/ui/sparkline";
import { useCurrency } from "@/lib/currency";
import { formatAmount } from "@/lib/formatUsd";
import { Coin } from "@/types";

//one coin of the grid view
const CryptoGrid = ({ coin }: { coin: Coin }) => {
    const { formatCompact } = useCurrency();
    const details = [
        { label: "Market cap", value: formatCompact(coin.marketCap) },
        { label: "Volume (24h)", value: formatCompact(coin.volume24h) },
        { label: "Supply", value: formatAmount(coin.supply) },
    ];

    return (
        <CoinLink coinId={coin.id} className="block panel p-5 outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring">
            <div className="flex h-11 items-center gap-3">
                <CoinLogo coin={coin} size={36} />
                <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{coin.name}</h3>
                    <p className="truncate text-sm text-muted-foreground">#{coin.rank} {coin.symbol}</p>
                </div>
                <PriceChange value={coin.change24h} className="shrink-0 text-sm" />
            </div>
            <div className="mt-4 flex h-8 items-center justify-between gap-3">
                <LivePrice value={coin.priceUsd} className="text-2xl font-semibold tabular-nums" />
                <Sparkline prices={coin.sparkline} />
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t pt-4">
                {details.map(({ label, value }) => (
                    <div key={label}>
                        <dt className="text-xs text-muted-foreground">{label}</dt>
                        <dd className="mt-1 text-sm font-medium tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>
        </CoinLink>
    );
};
export default CryptoGrid;
