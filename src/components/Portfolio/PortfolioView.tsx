"use client";
import { useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDialog } from "@/components/DialogBoxs";
import GhostPanel from "@/components/Portfolio/GhostPanel";
import PortfolioSkeleton from "@/components/Portfolio/portfolio-skeleton";
import HoldingsTable from "@/components/Transactions/holdings-table";
import TradesTable from "@/components/Transactions/trades-table";
import { Button } from "@/components/ui/button";
import { StatStrip } from "@/components/ui/stat-strip";
import StateMessage from "@/components/ui/state-message";
import { usePortfolio, useResetPortfolio } from "@/hooks/usePortfolio";
import { useCurrency } from "@/lib/currency";
import { errorMessage } from "@/lib/http";
import { LoadedPortfolio } from "@/types";
import { tone, totalValue } from "./ghosts";

export default function PortfolioView({ initial }: { initial?: LoadedPortfolio }) {
    const { data: portfolio, isError, isFetching, refetch } = usePortfolio(initial);
    const { formatMoney } = useCurrency();
    const [isResetting, setIsResetting] = useState(false);
    const reset = useResetPortfolio();

    if (!portfolio && isError && !isFetching) {
        return <StateMessage title="Couldn't load your portfolio" description="Something went wrong while loading it. Try again." onRetry={refetch} />;
    }
    if (!portfolio) return <PortfolioSkeleton />;
    if (!portfolio.tradeCount) {
        return (
            <StateMessage title={`You have ${formatMoney(portfolio.cash)} to practise with`}
                description="Open a coin and buy some. From your first trade on, two ghosts trade along with you: one always buys Bitcoin, one never sells. They show what your decisions are worth."
                action={{ href: "/", label: "Browse coins" }} />
        );
    }

    const { cash, startingCash, holdings, trades, tradeCount, realizedProfit } = portfolio;
    const value = totalValue(portfolio);
    const coinsValue = value === null ? null : value - cash;
    const cost = holdings.reduce((sum, holding) => sum + holding.cost, 0);

    const handleReset = () => reset.mutate(undefined, {
        onSuccess: () => {
            setIsResetting(false);
            toast.success("Your portfolio starts again");
        },
        onError: (err) => toast.error(errorMessage(err)),
    });

    return (
        <div className="space-y-6">
            <GhostPanel portfolio={portfolio} />
            <StatStrip stats={[
                { label: "Cash", value: formatMoney(cash) },
                { label: "Coins", value: coinsValue === null ? "N/A" : formatMoney(coinsValue), detail: `bought for ${formatMoney(cost)}` },
                { label: "Open profit or loss", value: coinsValue === null ? "N/A" : formatMoney(coinsValue - cost, true), className: coinsValue === null ? "" : tone(coinsValue - cost) },
                { label: "Profit or loss from sales", value: formatMoney(realizedProfit, true), className: tone(realizedProfit) },
            ]} />
            <section className="pt-6">
                <h2 className="mb-4 text-xl font-semibold">Coins you own</h2>
                {holdings.length ? <HoldingsTable holdings={holdings} total={value} /> : <p className="text-muted-foreground">You&apos;ve sold everything you bought.</p>}
            </section>
            <section className="pt-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold">Trades</h2>
                    <div className="flex gap-2 max-sm:-ml-3">
                        <Button variant="ghost" size="sm" onClick={() => setIsResetting(true)}><RotateCcw /> Start again</Button>
                        <Button asChild variant="secondary" size="sm"><a href="/api/portfolio/export" download><Download /> Download CSV</a></Button>
                    </div>
                </div>
                <TradesTable trades={trades} />
                {tradeCount > trades.length && <p className="mt-3 text-sm text-muted-foreground">These are your latest {trades.length} of {tradeCount} trades. The CSV file has all of them.</p>}
            </section>
            <ConfirmDialog open={isResetting} title="Start again?" description={`All your coins and trades will be removed, and you get ${formatMoney(startingCash)} of virtual cash. This can't be undone.`}
                confirmLabel="Start again" isPending={reset.isPending} onClose={() => setIsResetting(false)} onConfirm={handleReset} />
        </div>
    );
}
