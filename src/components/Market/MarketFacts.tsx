import PriceChange from "@/components/ui/price-change";
import Skeleton from "@/components/ui/Skeleton";
import { useGlobalStats } from "@/hooks/useMarket";
import { useCurrency } from "@/lib/currency";
import { GlobalStats } from "@/types";

//totals of the whole market in one line
export default function MarketFacts({ initial }: { initial?: GlobalStats }) {
    const { formatCompact } = useCurrency();
    const { data: stats, isError } = useGlobalStats(initial);
    const facts = [
        { label: "Market cap", value: stats && <>{formatCompact(stats.marketCap)} <PriceChange value={stats.marketCapChange24h} /></> },
        { label: "Volume (24h)", value: stats && formatCompact(stats.volume24h) },
        { label: "Bitcoin", value: stats && `${stats.btcDominance.toFixed(1)}%` },
        { label: "Ethereum", value: stats && `${stats.ethDominance.toFixed(1)}%` },
    ];
    return (
        <dl className="grid grid-flow-col grid-rows-2 justify-between gap-x-4 gap-y-1 whitespace-nowrap text-sm max-sm:w-full sm:flex sm:flex-wrap sm:gap-x-6">
            {facts.map(({ label, value }) => (
                <div key={label} className="flex h-6 items-center gap-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="flex items-center gap-1.5 font-medium tabular-nums">{value ?? (isError ? "–" : <Skeleton className="h-3.5 w-14" />)}</dd>
                </div>
            ))}
        </dl>
    );
}
