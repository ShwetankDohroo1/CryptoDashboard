"use client";
import { useMemo, useState } from "react";
import CryptoDisplay from "@/components/CryptoDisplay";
import HomeHero from "@/components/Market/HomeHero";
import MarketFacts from "@/components/Market/MarketFacts";
import Movers from "@/components/Market/Movers";
import UpdatedAt from "@/components/ui/updated-at";
import { useFavorites } from "@/hooks/useFavorites";
import { useTopCoins } from "@/hooks/useMarket";
import { DEFAULT_SORT, selectCoins } from "@/lib/sortCoins";
import { CoinsResponse, GlobalStats, LoadedPortfolio } from "@/types";

const PAGE_SIZE = 25;

type Props = { market?: CoinsResponse; stats?: GlobalStats; portfolio?: LoadedPortfolio; favorites?: string[] };

//home page content, starts from what the server already loaded
const MarketView = ({ market, stats, portfolio, favorites: initialFavorites }: Props) => {
    const [view, setView] = useState<"list" | "grid">("list");
    const [count, setCount] = useState(PAGE_SIZE);
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState(DEFAULT_SORT);
    const [onlyFavorites, setOnlyFavorites] = useState(false);

    const { favorites } = useFavorites(initialFavorites);
    const { data, isError, isFetching, refetch } = useTopCoins(market);

    const isLoading = !data && (!isError || isFetching);
    const coins = useMemo(() => selectCoins(data?.coins ?? [], { query, sort, favorites, onlyFavorites }), [data, query, sort, favorites, onlyFavorites]);

    return (
        <>
            <HomeHero portfolio={portfolio} market={data} isLoading={isLoading} />
            <section id="market" aria-labelledby="market-title">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
                    <h2 id="market-title" className="display text-xl">Crypto prices today</h2>
                    <MarketFacts initial={stats} />
                </div>
                <Movers coins={data?.coins ?? []} isLoading={isLoading} />
                {/* a failed refresh keeps showing the prices from before */}
                <CryptoDisplay view={view} onViewChange={setView} data={coins.slice(0, count)}
                    isLoading={isLoading} isError={!data && isError} onRetry={refetch}
                    showMore={() => setCount((previous) => previous + PAGE_SIZE)} canShowMore={count < coins.length}
                    query={query} onQueryChange={setQuery} sort={sort} onSortChange={setSort}
                    onlyFavorites={onlyFavorites} onOnlyFavoritesChange={setOnlyFavorites} />
                {data && <UpdatedAt time={data.updatedAt} isRefreshing={isFetching} className="mt-4" />}
            </section>
        </>
    );
};
export default MarketView;
