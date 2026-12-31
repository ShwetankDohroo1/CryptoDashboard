import ChartSkeleton from "@/components/ui/chart-skeleton";
import Skeleton, { SkeletonGroup, TextSkeleton } from "@/components/ui/Skeleton";
import TableSkeleton from "@/components/ui/table-skeleton";
import { SETTINGS } from "@/lib/labSettings";
import { STRATEGIES } from "./strategies";

export const labColumns = "grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]";

//same sizes as LabChart, ResultsTable and LuckCard
export const ResultsSkeleton = () => (
    <div className="space-y-6">
        <SkeletonGroup label="Loading past prices" className="panel p-5 sm:p-6">
            <TextSkeleton line="h-7" className="h-4.5 w-72 max-w-full" />
            <div className="mt-3 flex h-5 items-center gap-5">{STRATEGIES.map(({ id }) => <Skeleton key={id} className="h-3.5 w-20" />)}</div>
            <ChartSkeleton lines={3} className="mt-4 h-72 sm:h-96" />
        </SkeletonGroup>
        <TableSkeleton label="Loading results" rows={STRATEGIES.length} columns={6} hasLogo={false} />
        <div aria-hidden className="field p-5 sm:p-7">
            <TextSkeleton line="h-7" className="h-5.5 w-40" />
            <TextSkeleton line="mt-3 h-6" className="h-3.5 w-full max-w-2xl" />
            <TextSkeleton line="h-6" className="h-3.5 w-full max-w-2xl" />
            <TextSkeleton line="h-6" className="h-3.5 w-1/3 max-w-xs" />
            <div className="mt-6 grid gap-x-12 gap-y-9 border-t pt-6 md:grid-cols-2">
                {[...Array(2)].map((_, i) => (
                    <div key={i}>
                        <TextSkeleton line="h-6" className="h-4 w-28" />
                        <TextSkeleton line="mt-1 h-10" className="h-8 w-56" />
                        <Skeleton className="mt-5 h-1.5" />
                        <div className="mt-3 flex h-4 items-center justify-between">{[...Array(3)].map((_, j) => <Skeleton key={j} className="h-2.5 w-14" />)}</div>
                        <TextSkeleton line="mt-4 h-6" className="h-3.5 w-full" />
                        <TextSkeleton line="h-6" className="h-3.5 w-1/2" />
                    </div>
                ))}
            </div>
        </div>
        <div aria-hidden><TextSkeleton line="h-5" className="h-3 w-full" /><TextSkeleton line="h-5" className="h-3 w-2/3" /></div>
    </div>
);

//the whole page, with the form on the left
export const LabSkeleton = () => (
    <div className={labColumns}>
        <SkeletonGroup label="Loading the lab" className="panel space-y-5 p-5">
            {[...Array(SETTINGS.length + 1)].map((_, i) => <div key={i} className={i ? "max-lg:hidden" : ""}><TextSkeleton line="h-3.5" className="h-3 w-24" /><Skeleton className="mt-2 h-11 rounded-lg sm:h-10" /></div>)}
        </SkeletonGroup>
        <ResultsSkeleton />
    </div>
);
