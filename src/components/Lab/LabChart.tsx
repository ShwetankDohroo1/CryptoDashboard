import LineChart, { LineKey } from "@/components/ui/line-chart";
import { BacktestResult } from "@/lib/backtest";
import { STRATEGIES, strategyOf } from "./strategies";

//value of the money with each strategy, day by day
export default function LabChart({ name, results }: { name: string; results: BacktestResult[] }) {
    return (
        <section className="panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">What the money became with {name}</h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {STRATEGIES.map(({ id, name: strategy, color }) => <li key={id} className="flex items-center gap-2"><LineKey color={color} /> {strategy}</li>)}
            </ul>
            <LineChart label={`Value of the money with each strategy, invested in ${name}`} className="mt-4 h-72 sm:h-96"
                times={results[0].curve.map(({ time }) => time)}
                series={results.map((result) => ({ id: result.id, name: strategyOf(result).name, color: strategyOf(result).color, values: result.curve.map(({ price }) => price) }))} />
        </section>
    );
}
