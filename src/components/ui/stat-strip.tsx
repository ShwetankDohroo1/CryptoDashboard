import { cn } from "@/lib/utils";
import Skeleton, { SkeletonGroup } from "./Skeleton";

type Stat = { label: string; value: React.ReactNode; detail?: React.ReactNode; className?: string };

//the gaps show the color of the lines behind them. An odd last one takes the whole row on phones
const frame = "grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none";
const cellStyles = "bg-card p-5 max-lg:last:odd:col-span-2";

export function StatStrip({ stats }: { stats: Stat[] }) {
    return (
        <dl className={frame}>
            {stats.map(({ label, value, detail, className }) => (
                <div key={label} className={cellStyles}>
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className={cn("mt-1.5 text-lg font-semibold tabular-nums sm:text-xl", className)}>{value}</dd>
                    {detail && <dd className="mt-0.5 text-sm tabular-nums text-muted-foreground">{detail}</dd>}
                </div>
            ))}
        </dl>
    );
}

export function StatStripSkeleton({ count, label }: { count: number; label: string }) {
    return (
        <SkeletonGroup label={label} className={frame}>
            {[...Array(count)].map((_, i) => (
                <div key={i} className={cellStyles}>
                    <div className="flex h-5 items-center"><Skeleton className="h-3 w-20" /></div>
                    <div className="mt-1.5 flex h-7 items-center"><Skeleton className="h-5 w-28" /></div>
                </div>
            ))}
        </SkeletonGroup>
    );
}
