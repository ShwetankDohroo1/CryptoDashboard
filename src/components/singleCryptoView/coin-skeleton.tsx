import ChartSkeleton from "@/components/ui/chart-skeleton";
import Skeleton, { SkeletonGroup, TextSkeleton } from "@/components/ui/Skeleton";

//Sell is only there for coins the user owns
export const TradeButtonSkeleton = () => <SkeletonGroup label="Loading your cash" className="max-sm:flex-1"><Skeleton className="h-11 rounded-lg sm:w-20" /></SkeletonGroup>;

//same sizes as CoinHeader, PriceChart and CoinStats
export default function CoinSkeleton({ columns }: { columns: string }) {
    return (
        <SkeletonGroup label="Loading coin" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <div>
                    <div className="flex h-9 items-center gap-3"><Skeleton className="size-9 rounded-full" /><Skeleton className="h-5 w-40" /></div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                        <TextSkeleton line="h-10 sm:h-12" className="h-9 w-52" />
                        <div className="flex gap-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-3.5 w-16" />)}</div>
                    </div>
                </div>
                <div className="flex items-center gap-2 max-sm:w-full">
                    {[...Array(3)].map((_, i) => <Skeleton key={i} className="size-9 rounded-lg max-sm:size-11" />)}
                    <Skeleton className="h-11 rounded-lg max-sm:flex-1 sm:w-20" />
                </div>
            </div>
            <div className={columns}>
                <div className="panel p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <TextSkeleton line="h-7" className="h-4.5 w-32" />
                        <Skeleton className="h-11 w-full rounded-lg sm:h-10 sm:w-64" />
                    </div>
                    <ChartSkeleton className="h-72 sm:h-96" />
                </div>
                <div className="panel self-start p-5 sm:p-6">
                    <div className="mb-3 border-b pb-5">
                        <TextSkeleton line="h-5" className="h-3.5 w-40" />
                        <Skeleton className="mt-4 h-1.5" />
                        <div className="mt-3 flex h-5 items-center justify-between"><Skeleton className="h-3.5 w-16" /><Skeleton className="h-3.5 w-16" /></div>
                    </div>
                    {[...Array(4)].map((_, i) => <div key={i} className="flex h-13 items-center justify-between"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-4 w-20" /></div>)}
                </div>
            </div>
        </SkeletonGroup>
    );
}
