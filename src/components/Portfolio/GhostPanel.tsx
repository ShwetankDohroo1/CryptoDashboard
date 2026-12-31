import { LineKey } from "@/components/ui/line-chart";
import { useCurrency } from "@/lib/currency";
import { formatPercent } from "@/lib/formatUsd";
import { Portfolio } from "@/types";
import GhostChart from "./GhostChart";
import { BITCOIN_GHOST, ghostPanel, isTie, NEVER_SOLD_GHOST, tone, totalValue, YOU } from "./ghosts";

//what the user has, next to two versions of himself that decided one thing differently
export default function GhostPanel({ portfolio }: { portfolio: Portfolio }) {
    const { formatMoney } = useCurrency();
    const { startingCash, ghosts } = portfolio;
    const value = totalValue(portfolio);
    const percent = (amount: number) => formatPercent((amount / startingCash - 1) * 100);

    const verdict = (difference: number, good: string, bad: string, tie: string) =>
        isTie(difference, portfolio) ? tie : `${difference > 0 ? good : bad} ${formatMoney(Math.abs(difference))}.`;

    const rows = value === null || !ghosts ? [] : [
        {
            line: BITCOIN_GHOST, worth: ghosts.bitcoin, detail: "Buys Bitcoin each time you buy something.",
            verdict: verdict(value - ghosts.bitcoin, "Your choice of coins beats it by", "Your choice of coins has cost you", "Your choice of coins is about as good."),
        },
        {
            line: NEVER_SOLD_GHOST, worth: ghosts.neverSold, detail: "Buys what you buy, and keeps everything.",
            verdict: verdict(value - ghosts.neverSold, "Your selling paid off by", "Your selling has cost you", "Your selling has made no real difference so far."),
        },
    ];

    return (
        <section aria-label="You and your ghosts" className={ghostPanel.frame}>
            <div>
                <h2 className="flex items-center gap-2.5 text-sm text-muted-foreground"><LineKey {...YOU} /> You</h2>
                <p className="display mt-2 text-4xl tabular-nums sm:text-[2.75rem]">{value === null ? "N/A" : formatMoney(value)}</p>
                {value !== null && <p className="mt-2 text-sm tabular-nums text-muted-foreground"><span className={`font-medium ${tone(value - startingCash)}`}>{formatMoney(value - startingCash, true)} ({percent(value)})</span> since you started</p>}
            </div>
            <div className={ghostPanel.chart}>
                <h2 className="sr-only">The last 7 days</h2>
                <GhostChart portfolio={portfolio} className={ghostPanel.chartSize} />
            </div>
            {rows.length ? (
                <ul className={ghostPanel.ghosts}>
                    {rows.map(({ line, worth, detail, verdict }) => (
                        <li key={line.id}>
                            <h3 className="flex items-center gap-2.5 text-sm text-muted-foreground"><LineKey {...line} /> {line.name}</h3>
                            <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight">{formatMoney(worth)} <span className="text-sm font-normal tracking-normal text-muted-foreground">{percent(worth)}</span></p>
                            <p className="mt-1.5 text-sm text-muted-foreground">{detail} <span className="font-medium text-foreground">{verdict}</span></p>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-sm text-muted-foreground">A price is missing right now, so your ghosts can&apos;t be compared. Try again in a minute.</p>}
        </section>
    );
}
