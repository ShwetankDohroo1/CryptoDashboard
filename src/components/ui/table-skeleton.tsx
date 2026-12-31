import { cn } from "@/lib/utils";
import Skeleton, { SkeletonGroup } from "./Skeleton";

type Props = {
    label: string;
    rows?: number;
    columns?: number;
    //coins have a logo in front of the name
    hasLogo?: boolean;
    //the tables of coins end with a small chart
    hasChart?: boolean;
};

//smaller screens show fewer columns, like the real tables
const visibility = (column: number) => (column > 3 ? "max-lg:hidden" : column > 1 ? "max-md:hidden" : "");

//placeholder with the same frame, columns and row height as DataTable
export default function TableSkeleton({ label, rows = 8, columns = 5, hasLogo = true, hasChart }: Props) {
    const numbers = [...Array(columns - 1)].map((_, i) => i + 1);
    return (
        <SkeletonGroup label={label} className="panel overflow-hidden">
            <div className="flex h-12 items-center gap-6 border-b px-5">
                <div className="flex-[1.6]"><Skeleton className="h-3 w-12" /></div>
                {numbers.map((column) => <div key={column} className={cn("flex flex-1 justify-end", visibility(column))}><Skeleton className="h-3 w-14" /></div>)}
                {hasChart && <div className="flex w-28 justify-end max-lg:hidden"><Skeleton className="h-3 w-16" /></div>}
            </div>
            {[...Array(rows)].map((_, row) => (
                <div key={row} className="flex h-16 items-center gap-6 border-b px-5 last:border-b-0">
                    <div className="flex flex-[1.6] items-center gap-3">
                        <Skeleton className={cn("shrink-0", hasLogo ? "size-8 rounded-full" : "h-0.5 w-4.5")} />
                        <div className="space-y-2">
                            <Skeleton className={cn("h-3.5", ["w-20", "w-28", "w-16"][row % 3])} />
                            <Skeleton className="h-2.5 w-9" />
                        </div>
                    </div>
                    {numbers.map((column) => <div key={column} className={cn("flex flex-1 justify-end", visibility(column))}><Skeleton className={cn("h-3.5", column % 2 ? "w-18" : "w-12")} /></div>)}
                    {hasChart && <Skeleton className="h-7 w-28 max-lg:hidden" />}
                </div>
            ))}
        </SkeletonGroup>
    );
}
