import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldStyles } from "./input";

//the dropdown of the browser: phones show their own picker, and typing finds an option
export function Select({ className, ...props }: React.ComponentProps<"select">) {
    return (
        <span className={cn("relative block", className)}>
            <select className={cn(fieldStyles, "appearance-none truncate pr-9 [&>option]:bg-popover [&>option]:text-popover-foreground")} {...props} />
            <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        </span>
    );
}
