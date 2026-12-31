import Skeleton, { SkeletonGroup } from "@/components/ui/Skeleton";
import TableSkeleton from "@/components/ui/table-skeleton";

const ListsSkeleton = () => (
    <>
        <SkeletonGroup label="Loading your lists">
            <div className="mb-6 flex gap-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-28 rounded-lg" />)}</div>
            <div className="mb-3 flex h-9 items-center"><Skeleton className="h-3.5 w-16" /></div>
        </SkeletonGroup>
        <TableSkeleton label="Loading coins" rows={4} columns={6} hasChart />
    </>
);
export default ListsSkeleton;
