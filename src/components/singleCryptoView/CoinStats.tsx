import { useCurrency } from "@/lib/currency";
import { formatAmount, formatPercent } from "@/lib/formatUsd";
import { Coin } from "@/types";

//more numbers about the coin, only the ones CoinGecko has
const CoinStats = ({ coin }: { coin: Coin }) => {
    const { formatCompact, formatPrice } = useCurrency();
    const { low24h: low, high24h: high, priceUsd } = coin;
    const facts = [
        { label: "Market cap", value: formatCompact(coin.marketCap), detail: coin.rank ? `Rank #${coin.rank}` : null },
        { label: "Volume (24h)", value: formatCompact(coin.volume24h), detail: null },
        { label: "In circulation", value: formatAmount(coin.supply), detail: coin.maxSupply ? `of at most ${formatAmount(coin.maxSupply)}` : "No maximum" },
        ...(coin.ath !== null ? [{ label: "All-time high", value: formatPrice(coin.ath), detail: coin.athChange !== null ? `${formatPercent(coin.athChange, 1)} since then` : null }] : []),
    ];
    //the newest price can already be outside of the last 24h range
    const position = low !== null && high !== null && high > low ? Math.min(100, Math.max(0, ((priceUsd - low) / (high - low)) * 100)) : null;

    return (
        <section aria-label="Market data" className="panel p-5 sm:p-6">
            {position !== null && (
                <div className="mb-3 border-b pb-5">
                    <h3 className="text-sm text-muted-foreground">Last 24 hours, low to high</h3>
                    <div aria-hidden className="relative mt-4 h-1.5 rounded-full bg-secondary">
                        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-4 ring-card" style={{ left: `${position}%` }} />
                    </div>
                    <p className="mt-3 flex justify-between text-sm font-medium tabular-nums"><span>{formatPrice(low!)}</span><span>{formatPrice(high!)}</span></p>
                </div>
            )}
            <dl>
                {facts.map(({ label, value, detail }) => (
                    <div key={label} className="flex min-h-13 items-center justify-between gap-4">
                        <dt className="text-sm text-muted-foreground">{label}</dt>
                        <dd className="text-right font-medium tabular-nums">{value}{detail && <span className="block text-xs font-normal text-muted-foreground">{detail}</span>}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
};
export default CoinStats;
