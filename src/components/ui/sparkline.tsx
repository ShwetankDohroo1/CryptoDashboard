const WIDTH = 112;
const HEIGHT = 32;
const PADDING = 2;

//tiny 7 day price line. The change is always written next to it, so screen readers can skip the drawing
export default function Sparkline({ prices, className }: { prices: number[]; className?: string }) {
    if (prices.length < 2) return null;
    const low = Math.min(...prices);
    const range = Math.max(...prices) - low || 1;
    const points = prices.map((price, i) => {
        const x = PADDING + (i / (prices.length - 1)) * (WIDTH - 2 * PADDING);
        const y = HEIGHT - PADDING - ((price - low) / range) * (HEIGHT - 2 * PADDING);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return (
        <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} className={className}>
            <polyline points={points.join(" ")} fill="none" stroke={prices.at(-1)! < prices[0] ? "var(--loss)" : "var(--gain)"} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
