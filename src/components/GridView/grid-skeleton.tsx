import Skeleton, { SkeletonGroup } from "@/components/ui/Skeleton";

//same box sizes as the cards in gridViewBody
const GridSkeleton = () => (
    <SkeletonGroup label="Loading coins" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...Array(9)].map((_, i) => (
            <div key={i} className="panel p-5">
                <div className="flex h-11 items-center justify-between">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-14" />
                    </div>
                    <Skeleton className="h-4 w-14" />
                </div>
                <div className="mt-4 flex h-8 items-center"><Skeleton className="h-6 w-36" /></div>
                <div className="mt-4 grid h-10 grid-cols-3 gap-3 border-t pt-4 box-content">
                    {[...Array(3)].map((_, j) => <Skeleton key={j} className="h-8" />)}
                </div>
            </div>
        ))}
    </SkeletonGroup>
);
export default GridSkeleton;
