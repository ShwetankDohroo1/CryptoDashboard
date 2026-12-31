import { cn } from "@/lib/utils";

//looks shared by text fields and dropdowns. Phones zoom in on fields with less than 16 pixels, so the text is only smaller on larger screens
export const fieldStyles = "h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground hover:border-muted-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-loss aria-invalid:ring-loss/30 sm:h-10 sm:text-sm";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
    return <input className={cn(fieldStyles, className)} {...props} />;
}
