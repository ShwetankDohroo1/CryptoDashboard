import Link from "next/link";
import GhostChart from "@/components/Portfolio/GhostChart";
import { BITCOIN_GHOST, isTie, NEVER_SOLD_GHOST, tone, totalValue, YOU } from "@/components/Portfolio/ghosts";
import { Button } from "@/components/ui/button";
import ChartSkeleton from "@/components/ui/chart-skeleton";
import LineChart, { LineKey, Series } from "@/components/ui/line-chart";
import Skeleton, { SkeletonGroup, TextSkeleton } from "@/components/ui/Skeleton";
import { usePortfolio } from "@/hooks/usePortfolio";
import { useCurrency } from "@/lib/currency";
import { formatPercent } from "@/lib/formatUsd";
import { CoinsResponse, LoadedPortfolio, Portfolio } from "@/types";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const EXAMPLE_MONEY = 10_000;
const chartSize = "mt-3 h-52 sm:h-60";
const frame = "field mb-12 grid items-center gap-x-12 gap-y-8 p-5 sm:p-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]";

const Keys = ({ lines }: { lines: Omit<Series, "values">[] }) => (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        {lines.map(({ id, name, color, dash }) => <li key={id} className="flex items-center gap-2"><LineKey color={color} dash={dash} /> {name}</li>)}
    </ul>
);

const Frame = ({ title, actions, chart, children }: { title: string; actions: React.ReactNode; chart: React.ReactNode; children: React.ReactNode }) => (
    <section className={frame}>
        <div>
            <h1 className="display text-[1.75rem] sm:text-4xl">{title}</h1>
            <div className="mt-3 max-w-lg text-muted-foreground">{children}</div>
            <div className="mt-6 flex flex-wrap gap-2">{actions}</div>
        </div>
        {chart && <div className="flex min-w-0 flex-col">{chart}</div>}
    </section>
);

const ChartPlaceholder = ({ lines }: { lines: number }) => (
    <SkeletonGroup label="Loading the last 7 days">
        <TextSkeleton line="h-6" className="h-4 w-64 max-w-full" />
        <div className="mt-2 flex h-5 items-center gap-5">{[...Array(lines)].map((_, i) => <Skeleton key={i} className="h-3.5 w-24" />)}</div>
        <ChartSkeleton lines={lines} className={chartSize} />
    </SkeletonGroup>
);

//same sizes as Frame
const HeroSkeleton = () => (
    <div className={frame}>
        <SkeletonGroup label="Loading your portfolio">
            <TextSkeleton line="h-8 sm:h-10" className="h-7 w-full max-w-sm" />
            <TextSkeleton line="h-8 sm:h-10" className="h-7 w-56" />
            <TextSkeleton line="mt-3 h-6" className="h-3.5 w-full max-w-md" />
            <Skeleton className="mt-6 h-11 w-44 rounded-lg" />
        </SkeletonGroup>
        <ChartPlaceholder lines={3} />
    </div>
);

//explains the idea with what really happened in the last 7 days
const Example = ({ market: { coins, updatedAt } }: { market: CoinsResponse }) => {
    const { formatMoney } = useCurrency();
    const values = ["ethereum", "bitcoin"].map((id) => {
        const prices = coins.find((coin) => coin.id === id)?.sparkline ?? [];
        return prices.map((price) => (price / prices[0]) * EXAMPLE_MONEY);
    });
    const [ether, bitcoin] = values;
    if (ether.length < 2 || ether.length !== bitcoin.length) return null;

    const series = [{ ...YOU, name: "Ethereum", values: ether }, { ...BITCOIN_GHOST, values: bitcoin }];
    const times = ether.map((_, i) => updatedAt - WEEK + (i / (ether.length - 1)) * WEEK);
    return (
        <>
            <h2 className="font-medium">
                Example: {formatMoney(EXAMPLE_MONEY)} put into Ethereum a week ago is {formatMoney(ether.at(-1)!)} now. Its Bitcoin ghost has {formatMoney(bitcoin.at(-1)!)}.
            </h2>
            <Keys lines={series} />
            <LineChart label="Example: Ethereum and its Bitcoin ghost over the last 7 days" times={times} series={series} isFilled className={chartSize} />
        </>
    );
};

const Status = ({ portfolio }: { portfolio: Portfolio }) => {
    const { formatMoney } = useCurrency();
    const { ghosts, startingCash } = portfolio;
    const value = totalValue(portfolio);
    const actions = <Button asChild size="lg"><Link href="/user/portfolio">Open your portfolio</Link></Button>;
    if (value === null || !ghosts) {
        return <Frame title="Your ghosts are waiting for prices" actions={actions} chart={null}><p>The price of one of your coins is missing right now. Try again in a minute.</p></Frame>;
    }

    const ahead = value - ghosts.bitcoin;
    const title = isTie(ahead, portfolio) ? "You're level with your Bitcoin ghost"
        : ahead > 0 ? `You're ${formatMoney(ahead)} ahead of your Bitcoin ghost`
            : `Your Bitcoin ghost is ${formatMoney(-ahead)} ahead of you`;
    const gain = value - startingCash;
    const chart = (
        <>
            <h2 className="font-medium">The last 7 days</h2>
            <Keys lines={[YOU, BITCOIN_GHOST, NEVER_SOLD_GHOST]} />
            <GhostChart portfolio={portfolio} className={chartSize} />
        </>
    );
    return (
        <Frame title={title} actions={actions} chart={chart}>
            <p className="tabular-nums">
                Your portfolio is worth {formatMoney(value)}, <span className={`font-medium ${tone(gain)}`}>{formatMoney(gain, true)} ({formatPercent((gain / startingCash) * 100)})</span> since you started.
            </p>
        </Frame>
    );
};

//visitors see what the site is about, users how they are doing
export default function HomeHero({ portfolio: initial, market, isLoading }: { portfolio?: LoadedPortfolio; market?: CoinsResponse; isLoading: boolean }) {
    const { data: portfolio, isPending } = usePortfolio(initial);
    const { formatMoney } = useCurrency();
    if (isPending) return <HeroSkeleton />;
    if (portfolio?.tradeCount) return <Status portfolio={portfolio} />;
    return (
        <Frame title="Practise crypto trading. Then face your ghosts." chart={market ? <Example market={market} /> : isLoading && <ChartPlaceholder lines={2} />} actions={
            <>
                <Button asChild size="lg"><a href="#market">Pick your first coin</a></Button>
                <Button asChild size="lg" variant="secondary"><Link href="/lab">Test a strategy</Link></Button>
            </>
        }>
            <p>You get {formatMoney(portfolio?.startingCash ?? 100_000)} of virtual cash and real prices. Two ghosts copy your trades: one buys Bitcoin instead, one never sells. If they end up richer than you, you know why.</p>
        </Frame>
    );
}
