import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

//change in percent with the direction shown by an icon as well as color
export default function PriceChange({ value, className }: { value: number | null; className?: string }) {
    if (value === null) return <span className={cn("text-muted-foreground", className)}>–</span>;
    //stablecoins hardly move, and a red or green 0.00% would look like a change
    if (Math.abs(value) < 0.005) return <span className={cn("tabular-nums text-muted-foreground", className)}>0.00%</span>;
    const isNegative = value < 0;
    const Icon = isNegative ? ArrowDown : ArrowUp;
    return (
        <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", isNegative ? "text-loss" : "text-gain", className)}>
            <Icon aria-hidden strokeWidth={2.75} className="size-3.5" />
            <span className="sr-only">{isNegative ? "Down" : "Up"}</span>
            {Math.abs(value).toFixed(2)}%
        </span>
    );
}
