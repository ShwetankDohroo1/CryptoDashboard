import Image from "next/image";
import { cn } from "@/lib/utils";
import { Coin } from "@/types";

//logo of a coin, or its first letters if it has none. The name is always next to it, so it is hidden from screen readers.
//isFirst is for logos that are visible at once, the others wait until they are scrolled to
export default function CoinLogo({ coin, size = 32, isFirst, className }: { coin: Pick<Coin, "image" | "symbol">; size?: number; isFirst?: boolean; className?: string }) {
    if (coin.image) return <Image src={coin.image} alt="" width={size} height={size} loading={isFirst ? "eager" : "lazy"} className={cn("shrink-0 rounded-full", className)} />;
    return (
        <span aria-hidden style={{ width: size, height: size }} className={cn("flex shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium", className)}>
            {coin.symbol.slice(0, 2)}
        </span>
    );
}
