import { useState } from "react";
import { Button } from "@/components/ui/button";
import LineChart from "@/components/ui/line-chart";
import Segmented from "@/components/ui/segmented";
import ChartSkeleton from "@/components/ui/chart-skeleton";
import { SkeletonGroup } from "@/components/ui/Skeleton";
import { useCoinHistory } from "@/hooks/useMarket";
import { formatPercent, formatQuantity } from "@/lib/formatUsd";
import { cn } from "@/lib/utils";
import { Coin, PricePoint, Trade } from "@/types";

const ranges = ["1d", "7d", "30d", "90d", "1y"].map((value) => ({ value, label: value.toUpperCase() }));
const FIRST_RANGE = "7d";

type Props = {
    coin: Coin;
    //the trades of the user with this coin
    trades: Trade[];
    //what the server already put into the page
    initial?: { points: PricePoint[]; updatedAt: number };
};

//price history of one coin, with the moments at which the user traded it
export default function PriceChart({ coin, trades, initial }: Props) {
    const [range, setRange] = useState(FIRST_RANGE);
    const { data, isError, isFetching, isPlaceholderData, refetch } = useCoinHistory(coin.id, range, range === FIRST_RANGE ? initial : undefined);
    const change = data && data.length > 1 && !isPlaceholderData ? (data.at(-1)!.price / data[0].price - 1) * 100 : null;

    const renderChart = () => {
        if (isError && !isFetching && (!data || isPlaceholderData)) {
            return (
                <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 text-center text-sm text-muted-foreground">
                    <p>Couldn&apos;t load the price history. Wait a minute, then try again.</p>
                    <Button variant="secondary" onClick={() => refetch()}>Try again</Button>
                </div>
            );
        }
        if (!data) return <SkeletonGroup label="Loading price history" className="h-full"><ChartSkeleton className="h-full" /></SkeletonGroup>;
        if (data.length < 2) return <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No price history for this range.</p>;
        return (
            <LineChart label={`Price of ${coin.name}`} isFilled className={cn("h-full transition-opacity", isPlaceholderData && "opacity-40")}
                //a new line for every range, so that it is drawn again
                key={data[0].time}
                times={data.map(({ time }) => time)} series={[{ id: "price", name: "Price", color: data.at(-1)!.price < data[0].price ? "var(--loss)" : "var(--gain)", values: data.map(({ price }) => price) }]}
                markers={trades.map(({ id, type, quantity, createdAt }) => ({ id, type, time: createdAt, text: `You ${type === "buy" ? "bought" : "sold"} ${formatQuantity(quantity)} ${coin.symbol}` }))} />
        );
    };

    return (
        <section className="flex min-w-0 flex-col panel p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex flex-wrap items-baseline gap-x-3 text-lg font-semibold">
                    Price history {change !== null && <span className="text-sm font-normal tabular-nums text-muted-foreground">{formatPercent(change)} in this range</span>}
                </h2>
                <Segmented label="Chart range" options={ranges} value={range} onChange={setRange} className="max-sm:w-full" />
            </div>
            <div className="h-72 sm:h-96 lg:h-auto lg:min-h-96 lg:flex-1 lg:[&>*]:h-full">{renderChart()}</div>
        </section>
    );
}
