import { cn } from "@/lib/utils";
import Skeleton from "./Skeleton";

//made up, only has to look like a price
const HEIGHTS = [62, 58, 66, 60, 49, 53, 41, 46, 38, 44, 36, 27, 33, 30, 41, 37, 45, 39, 28, 32, 22, 29, 24, 16, 20];
const ROWS = 5;
const TIMES = 5;

const path = (shift: number) => `M${HEIGHTS.map((y, i) => `${(i / (HEIGHTS.length - 1)) * 100} ${shift ? 58 - (58 - y) / (1 + shift) + 6 * shift : y}`).join("L")}`;

//placeholder with the frame of LineChart: lines, prices on the right, times below
export default function ChartSkeleton({ lines = 1, className }: { lines?: number; className?: string }) {
    return (
        <div aria-hidden className={cn("flex gap-3 pb-7 pt-2", className)}>
            <div className="relative min-w-0 flex-1">
                <div className="absolute inset-0 flex flex-col justify-between">{[...Array(ROWS)].map((_, i) => <div key={i} className="h-px bg-border" />)}</div>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full animate-pulse motion-reduce:animate-none">
                    {[...Array(lines)].map((_, i) => <path key={i} d={path(i)} fill="none" stroke="var(--foreground)" strokeOpacity={0.14} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
                </svg>
                <div className="absolute inset-x-0 top-full mt-3.5 flex justify-between px-4">{[...Array(TIMES)].map((_, i) => <Skeleton key={i} className="h-2.5 w-9 even:max-sm:hidden" />)}</div>
            </div>
            <div className="flex w-10 flex-col justify-between">{[...Array(ROWS)].map((_, i) => <div key={i} className="flex h-0 items-center"><Skeleton className="h-2.5 w-full" /></div>)}</div>
        </div>
    );
}
