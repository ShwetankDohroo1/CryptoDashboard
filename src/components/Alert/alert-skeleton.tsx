import Skeleton, { SkeletonGroup } from "../ui/Skeleton";

//same sizes as alert-card
const AlertSkeletons = () => (
    <SkeletonGroup label="Loading your alerts" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
            <div key={i} className="panel p-5">
                <div className="flex h-11 items-center gap-3 sm:h-9"><Skeleton className="size-8 rounded-full" /><Skeleton className="h-4 w-24" /></div>
                <div className="mt-4 flex h-5 items-center"><Skeleton className="h-3.5 w-16" /></div>
                <div className="flex h-8 items-center"><Skeleton className="h-6 w-32" /></div>
                <div className="mt-4 flex h-9 items-center"><Skeleton className="h-3.5 w-44" /></div>
            </div>
        ))}
    </SkeletonGroup>
);
export default AlertSkeletons;
