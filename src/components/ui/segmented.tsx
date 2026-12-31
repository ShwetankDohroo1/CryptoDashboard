import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string; Icon?: React.ComponentType<{ className?: string }> };

type Props<T extends string> = { label?: string; labelledBy?: string; options: readonly Option<T>[]; value: T; onChange: (value: T) => void; className?: string };

//a few options of which one is chosen, options with an icon show only that
export default function Segmented<T extends string>({ label, labelledBy, options, value, onChange, className }: Props<T>) {
    return (
        <div role="group" aria-label={label} aria-labelledby={labelledBy} className={cn("inline-flex rounded-lg bg-secondary/60 p-1", className)}>
            {options.map(({ value: option, label: name, Icon }) => (
                <button key={option} type="button" aria-pressed={option === value} aria-label={Icon && name} title={Icon && name} onClick={() => onChange(option)}
                    className={cn("flex h-9 min-w-9 flex-1 items-center justify-center rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:h-8", option === value ? "bg-foreground/14 text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    {Icon ? <Icon className="size-4" /> : name}
                </button>
            ))}
        </div>
    );
}
