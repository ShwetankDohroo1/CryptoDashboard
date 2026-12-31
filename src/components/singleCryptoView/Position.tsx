import { tone } from "@/components/Portfolio/ghosts";
import { useCurrency } from "@/lib/currency";
import { formatPercent, formatQuantity } from "@/lib/formatUsd";
import { Coin, Holding } from "@/types";

//how much of this coin the user has, and whether buying it was a good idea so far
export default function Position({ coin, holding: { quantity, cost } }: { coin: Coin; holding: Holding }) {
    const { formatMoney, formatPrice } = useCurrency();
    const worth = quantity * coin.priceUsd;
    const profit = worth - cost;
    return (
        <section className="field @container p-5 sm:p-6">
            <h2 className="text-sm text-muted-foreground">Your {coin.name}</h2>
            <p className="display mt-1.5 text-[clamp(1.5rem,9cqi,1.875rem)] tabular-nums">{formatMoney(worth)}</p>
            <p className={`mt-1 text-sm font-medium tabular-nums ${tone(profit)}`}>{formatMoney(profit, true)} ({formatPercent((profit / cost) * 100)})</p>
            <dl className="mt-5 space-y-2 border-t pt-4 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">You own</dt><dd className="font-medium tabular-nums">{formatQuantity(quantity)} {coin.symbol}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Average buy price</dt><dd className="font-medium tabular-nums">{formatPrice(cost / quantity)}</dd></div>
            </dl>
        </section>
    );
}
