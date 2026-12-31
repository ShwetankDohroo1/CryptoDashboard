import { ghostPanel } from "@/components/Portfolio/ghosts";
import ChartSkeleton from "@/components/ui/chart-skeleton";
import { SkeletonGroup, TextSkeleton } from "@/components/ui/Skeleton";
import { StatStripSkeleton } from "@/components/ui/stat-strip";
import TableSkeleton from "@/components/ui/table-skeleton";

//same sizes as GhostPanel and what follows below it
const PortfolioSkeleton = () => (
    <div className="space-y-6">
        <SkeletonGroup label="Loading your portfolio" className={ghostPanel.frame}>
            <div>
                <TextSkeleton line="h-5" className="h-3.5 w-16" />
                <TextSkeleton line="mt-2 h-10 sm:h-12" className="h-8 w-60 max-w-full" />
                <TextSkeleton line="mt-2 h-5" className="h-3.5 w-52" />
            </div>
            <div className={ghostPanel.chart}><ChartSkeleton lines={3} className={ghostPanel.chartSize} /></div>
            <div className={ghostPanel.ghosts}>
                {[...Array(2)].map((_, i) => (
                    <div key={i}>
                        <TextSkeleton line="h-5" className="h-3.5 w-28" />
                        <TextSkeleton line="mt-2 h-7" className="h-5 w-36" />
                        <TextSkeleton line="mt-1.5 h-5" className="h-3 w-full" />
                        <TextSkeleton line="h-5" className="h-3 w-2/3" />
                    </div>
                ))}
            </div>
        </SkeletonGroup>
        <StatStripSkeleton count={4} label="Loading totals" />
        <section className="pt-6">
            <h2 className="mb-4 text-xl font-semibold">Coins you own</h2>
            <TableSkeleton label="Loading your coins" rows={4} columns={6} />
        </section>
    </div>
);
export default PortfolioSkeleton;
