import CoinLink from "@/components/ui/coin-link";
import CoinLogo from "@/components/ui/coin-logo";
import PriceChange from "@/components/ui/price-change";
import Skeleton, { SkeletonGroup } from "@/components/ui/Skeleton";
import { Coin } from "@/types";

const COUNT = 3;

//the biggest gains and losses of the day, phones scroll through them sideways
export default function Movers({ coins, isLoading }: { coins: Coin[]; isLoading: boolean }) {
    if (isLoading) {
        return (
            <SkeletonGroup label="Loading what moves most" className="mb-6 flex items-center gap-3 overflow-hidden max-lg:flex-col max-lg:items-start">
                <h3 className="shrink-0 text-sm text-muted-foreground">Moving most today</h3>
                <div className="flex gap-2">{[...Array(2 * COUNT)].map((_, i) => <Skeleton key={i} className="h-11 w-34 rounded-lg sm:h-10" />)}</div>
            </SkeletonGroup>
        );
    }
    if (coins.length < 2 * COUNT) return null;
    const byChange = [...coins].sort((a, b) => b.change24h - a.change24h);
    return (
        <section aria-labelledby="movers" className="mb-6 flex items-center gap-3 max-lg:flex-col max-lg:items-start">
            <h3 id="movers" className="shrink-0 text-sm text-muted-foreground">Moving most today</h3>
            {/* relative keeps the hidden texts inside of the scroll area, they would widen the page */}
            <ul className="relative flex gap-2 max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] sm:flex-wrap">
                {[...byChange.slice(0, COUNT), ...byChange.slice(-COUNT).reverse()].map((coin) => (
                    <li key={coin.id}>
                        <CoinLink coinId={coin.id} title={coin.name} className="flex h-11 items-center gap-2 rounded-lg border bg-card pl-2.5 pr-3.5 text-sm outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-10">
                            <CoinLogo coin={coin} size={22} isFirst />
                            <span className="font-medium">{coin.symbol}</span>
                            <PriceChange value={coin.change24h} />
                        </CoinLink>
                    </li>
                ))}
            </ul>
        </section>
    );
}
