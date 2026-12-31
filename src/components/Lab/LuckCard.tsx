import { BacktestResult } from "@/lib/backtest";
import { strategyOf } from "./strategies";

const verdict = (luck: number) => {
    if (luck >= 95) return "Its moments were better than almost all others. Luck alone rarely does that.";
    if (luck >= 80) return `Its moments were good, but ${Math.round(100 - luck)}% of random dates did just as well. That can still be luck.`;
    if (luck > 20) return "Its moments were about as good as random ones. The result comes from the coin, not from the timing.";
    return "Its moments were worse than most random ones. The timing did harm.";
};

//did the strategies that wait for the right moment really find it?
export default function LuckCard({ results, days }: { results: BacktestResult[]; days: number }) {
    const timed = results.filter(({ id }) => id === "dip" || id === "trend");
    return (
        <section className="field p-5 sm:p-7">
            <h2 className="display text-2xl">Skill or luck?</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
                Two of the strategies wait for the right moment. To see if they found it, the exact same pattern of being in and out of the market is started on each of the {days - 2} other days of the year, and the results are compared.
            </p>
            <div className="mt-6 grid gap-x-12 gap-y-9 border-t pt-6 md:grid-cols-2">
                {timed.map((result) => {
                    const { name } = strategyOf(result);
                    return (
                        <div key={result.id}>
                            <h3 className="font-medium">{name}</h3>
                            {result.luck === null ? <p className="mt-2 text-sm text-muted-foreground">It never changed how much was invested, so there is no timing to judge.</p> : (
                                <>
                                    <p className="mt-1 flex flex-wrap items-baseline gap-x-3"><span className="display text-4xl">{Math.round(result.luck)}%</span> of the other dates did worse</p>
                                    <div aria-hidden className="relative mt-5 h-1.5 rounded-full bg-secondary">
                                        <div className="absolute left-1/2 top-1/2 h-4 w-px -translate-y-1/2 bg-foreground/50" />
                                        <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" style={{ left: `${result.luck}%` }} />
                                    </div>
                                    <div aria-hidden className="mt-3 flex justify-between text-xs text-muted-foreground"><span>Worst timing</span><span>Random</span><span>Best timing</span></div>
                                    <p className="mt-4 font-medium">{verdict(result.luck)}</p>
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
