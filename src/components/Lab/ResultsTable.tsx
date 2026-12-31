import DataTable, { Column } from "@/components/ui/data-table";
import { LineKey } from "@/components/ui/line-chart";
import { BacktestResult } from "@/lib/backtest";
import { useCurrency } from "@/lib/currency";
import { formatPercent } from "@/lib/formatUsd";
import { strategyOf } from "./strategies";

const Return = ({ percent }: { percent: number }) => <span className={percent < 0 ? "text-loss" : percent > 0 ? "text-gain" : ""}>{formatPercent(percent, 1)}</span>;

const fall = ({ maxDrawdown }: BacktestResult) => (maxDrawdown ? formatPercent(-maxDrawdown, 1) : "None");

//the numbers behind the chart, best result first
export default function ResultsTable({ results }: { results: BacktestResult[] }) {
    const { formatMoney } = useCurrency();
    const columns: Column<BacktestResult>[] = [
        {
            id: "strategy", header: "Strategy", className: "max-md:whitespace-normal",
            cell: (result) => {
                const { name, description, color } = strategyOf(result);
                return (
                    <span className="flex items-center gap-3 py-2">
                        <LineKey color={color} />
                        <span><span className="block font-medium">{name}</span><span className="block text-xs text-muted-foreground">{description}</span></span>
                    </span>
                );
            },
        },
        {
            id: "value", header: "In the end", className: "text-right",
            cell: (result) => (
                <>
                    <span className="block font-medium">{formatMoney(result.finalValue)}</span>
                    <span className="block text-xs md:hidden"><Return percent={result.returnPercent} /></span>
                </>
            ),
        },
        { id: "return", header: "Return", className: "text-right max-md:hidden", cell: ({ returnPercent }) => <Return percent={returnPercent} /> },
        { id: "fall", header: "Worst fall", className: "text-right max-md:pr-5", cell: fall },
        { id: "trades", header: "Trades", className: "text-right max-md:hidden", cell: ({ tradeCount }) => tradeCount },
        { id: "days", header: "Days invested", className: "text-right max-md:hidden", cell: ({ timeInMarket }) => `${Math.round(timeInMarket)}%` },
    ];
    return <DataTable columns={columns} rows={[...results].sort((a, b) => b.finalValue - a.finalValue)} getKey={({ id }) => id} />;
}
