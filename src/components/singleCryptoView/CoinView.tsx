"use client";
import { useState } from "react";
import Link from "next/link";
import { TradeDialog } from "@/components/DialogBoxs";
import CoinActions from "@/components/singleCryptoView/CoinActions";
import CoinSkeleton, { TradeButtonSkeleton } from "@/components/singleCryptoView/coin-skeleton";
import CoinHeader from "@/components/singleCryptoView/CoinHeader";
import CoinStats from "@/components/singleCryptoView/CoinStats";
import Converter from "@/components/singleCryptoView/Converter";
import Position from "@/components/singleCryptoView/Position";
import PriceChart from "@/components/singleCryptoView/PriceChart";
import { Button } from "@/components/ui/button";
import StateMessage from "@/components/ui/state-message";
import UpdatedAt from "@/components/ui/updated-at";
import { useCoin } from "@/hooks/useMarket";
import { usePortfolio } from "@/hooks/usePortfolio";
import { CoinResponse, LoadedPortfolio, PricePoint, TradeType } from "@/types";

type Props = {
    coinId: string;
    //what the server already put into the page
    initial?: CoinResponse;
    history?: PricePoint[];
    portfolio?: LoadedPortfolio;
};

const columns = "grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]";

//everything about one coin. Starts from the data the server fetched, the page around it is in coin/[coinId]/page.tsx
const CoinView = ({ coinId, initial, history, portfolio: initialPortfolio }: Props) => {
    const { data: portfolio, isPending } = usePortfolio(initialPortfolio);
    const { data, isError, isFetching, refetch } = useCoin(coinId, initial);
    const [trade, setTrade] = useState<TradeType | null>(null);

    if (!data && isError && !isFetching) {
        return <StateMessage title="Couldn't load this coin" description="The price service may be busy, or the coin may not exist. Wait a minute, then try again." onRetry={refetch} />;
    }
    if (!data) return <CoinSkeleton columns={columns} />;

    const { coin, updatedAt } = data;
    const holding = portfolio?.holdings.find((item) => item.coinId === coin.id);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <CoinHeader coin={coin} />
                <div className="flex items-center gap-2 max-sm:w-full">
                    <CoinActions coin={coin} />
                    {isPending && <TradeButtonSkeleton />}
                    {portfolio && (
                        <>
                            {holding && <Button size="lg" variant="secondary" className="max-sm:flex-1 max-sm:px-4" onClick={() => setTrade("sell")}>Sell<span className="sr-only"> {coin.name}</span></Button>}
                            <Button size="lg" className="max-sm:flex-1 max-sm:px-4" onClick={() => setTrade("buy")}>Buy<span className="sr-only"> {coin.name}</span></Button>
                            <TradeDialog type={trade} coin={coin} cash={portfolio.cash} held={holding?.quantity ?? 0} onClose={() => setTrade(null)} />
                        </>
                    )}
                </div>
            </div>
            <div className={columns}>
                <PriceChart coin={coin} trades={portfolio?.trades.filter((item) => item.coinId === coin.id) ?? []} initial={history && initial && { points: history, updatedAt: initial.updatedAt }} />
                <div className="grid content-start gap-6 sm:max-lg:grid-cols-2">
                    {holding && <Position coin={coin} holding={holding} />}
                    <CoinStats coin={coin} />
                </div>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
                <Converter coin={coin} />
                <section className="flex flex-col items-start panel p-5 sm:p-6">
                    <h2 className="text-lg font-semibold">What if you had invested a year ago?</h2>
                    <p className="mb-4 mt-2 text-sm text-muted-foreground">Replay a lump sum, a monthly plan, buying the dips and following the trend on the past year of {coin.name} prices.</p>
                    <Button asChild variant="secondary" className="mt-auto"><Link href={`/lab?coin=${encodeURIComponent(coin.id)}`}>Test {coin.name} in the Lab</Link></Button>
                </section>
            </div>
            <UpdatedAt time={updatedAt} isRefreshing={isFetching} />
        </div>
    );
};
export default CoinView;
