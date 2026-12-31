"use client";
import { useState } from "react";
import { useCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

//a price that is green or red for a moment after it went up or down
export default function LivePrice({ value, className }: { value: number; className?: string }) {
    const { formatPrice } = useCurrency();
    const [last, setLast] = useState({ value, direction: 0 });
    if (last.value !== value) setLast({ value, direction: Math.sign(value - last.value) });
    return (
        //the key starts the animation again with every change
        <span key={value} className={cn(last.direction !== 0 && "animate-tick", className)} style={{ "--tick": last.direction < 0 ? "var(--loss)" : "var(--gain)" } as React.CSSProperties}>
            {formatPrice(value)}
        </span>
    );
}
