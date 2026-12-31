import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium outline-none transition-[background-color,color,scale] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground hover:bg-primary/88",
                destructive: "bg-destructive text-white hover:bg-destructive/85",
                secondary: "bg-secondary text-foreground hover:bg-secondary/75",
                ghost: "hover:bg-secondary",
                //the one that is chosen among several
                selected: "bg-foreground/14 text-foreground",
            },
            size: {
                default: "h-10 px-4.5 has-[>svg]:px-3.5",
                sm: "h-9 px-3.5 has-[>svg]:px-3",
                lg: "h-11 px-6",
                //large enough for a thumb on phones
                icon: "size-9 max-sm:size-11",
            },
        },
        defaultVariants: { variant: "default", size: "default" },
    }
);

type Props = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: Props) {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
