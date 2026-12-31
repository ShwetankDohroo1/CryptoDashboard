"use client";
import { memo, useId, useState } from "react";
import { useIsBrowser } from "@/hooks/useIsBrowser";
import { formatTimeTick, nearestIndex, timeTicks, valueTicks } from "@/lib/chart";
import { useCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { TradeType } from "@/types";

//values are in dollars, one for each time. Lines need more than a color to tell them apart when color is all they differ in
export type Series = { id: string; name: string; color: string; values: number[]; dash?: string; width?: number };

//something that happened at a moment, drawn on the first line
export type Marker = { id: string; time: number; type: TradeType; text: string };

type Props = {
    //says what the lines are, for screen readers
    label: string;
    times: number[];
    series: Series[];
    markers?: Marker[];
    //shades the area below the first line, and marks where it is now
    isFilled?: boolean;
    //has to give it a height
    className?: string;
};

//the drawing is stretched to the size of the page, so it needs no measuring and is already in the HTML of the server
const SIZE = 1000;
const DAY = 24 * 60 * 60 * 1000;

export const LineKey = ({ color, dash }: Pick<Series, "color" | "dash">) => (
    <svg aria-hidden width={18} height={3} className="shrink-0"><line x1={1} x2={17} y1={1.5} y2={1.5} stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={dash} /></svg>
);

const MarkerShape = ({ type }: { type: TradeType }) => (
    <svg aria-hidden viewBox="0 0 12 11" className="size-3 overflow-visible fill-primary stroke-card" strokeWidth={2} paintOrder="stroke">
        <path d={type === "buy" ? "M6 0 12 11H0Z" : "M6 11 0 0H12Z"} />
    </svg>
);

type Scale = { first: number; span: number; low: number; high: number };

const toX = (time: number, { first, span }: Scale) => (time - first) / span;
const toY = (value: number, { low, high }: Scale) => (high - value) / (high - low);

//apart from the rest, so that moving the pointer doesn't draw the lines again
const Lines = memo(function Lines({ times, series, first, span, low, high, rows, isFilled }: Scale & { times: number[]; series: Series[]; rows: number; isFilled?: boolean }) {
    const fade = useId();
    const scale = { first, span, low, high };
    const paths = series.map(({ values }) => values.map((value, i) => `${(toX(times[i], scale) * SIZE).toFixed(1)} ${(toY(value, scale) * SIZE).toFixed(1)}`).join("L"));
    return (
        <svg aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            {Array.from({ length: rows }, (_, i) => (
                <line key={i} x1={0} x2={SIZE} y1={(i / (rows - 1)) * SIZE} y2={(i / (rows - 1)) * SIZE} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
            ))}
            <g className="animate-draw">
                {isFilled && (
                    <>
                        <linearGradient id={fade} x1={0} x2={0} y1={0} y2={1}>
                            <stop offset="0%" stopColor={series[0].color} stopOpacity={0.28} />
                            <stop offset="100%" stopColor={series[0].color} stopOpacity={0} />
                        </linearGradient>
                        <path d={`M0 ${SIZE}L${paths[0]}L${SIZE} ${SIZE}Z`} fill={`url(#${fade})`} />
                    </>
                )}
                {/* the first line matters most, so it is on top */}
                {series.map(({ id, color, dash, width = 2 }, i) => (
                    <path key={id} d={`M${paths[i]}`} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                )).reverse()}
            </g>
        </svg>
    );
});

//lines over time with a value for every moment: point at it, drag over it, or use the arrow keys
export default function LineChart({ label, times, series, markers = [], isFilled, className }: Props) {
    const { rate, formatAxis, formatMoney, formatPrice } = useCurrency();
    const [chosen, setChosen] = useState<number | null>(null);
    //the server knows neither the language nor the timezone of the visitor
    const isBrowser = useIsBrowser();

    const all = series.flatMap(({ values }) => values);
    //round numbers in the currency that is shown
    const ticks = valueTicks(Math.min(...all) * rate, Math.max(...all) * rate);
    const first = times[0];
    const last = times.at(-1)!;
    const scale: Scale = { first, span: last - first || 1, low: ticks[0] / rate, high: ticks.at(-1)! / rate };

    const active = chosen !== null && chosen < times.length ? chosen : null;
    const isDaily = scale.span / times.length > 0.8 * DAY;
    const formatTime = (time: number) => new Date(time).toLocaleString(undefined, isDaily ? { dateStyle: "medium" } : { dateStyle: "medium", timeStyle: "short" });
    //small prices need more decimals than amounts of money
    const formatValue = (value: number) => (Math.abs(value * rate) < 1 ? formatPrice(value) : formatMoney(value));
    //what has just happened is newer than the last price, it belongs to the end of the line
    const placed = markers.filter(({ time }) => time >= first).map((marker) => ({ ...marker, index: nearestIndex(times, marker.time) }));
    const notes = placed.filter(({ index }) => index === active);

    const point = (event: React.PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        setChosen(nearestIndex(times, first + ((event.clientX - box.left) / box.width) * scale.span));
    };

    const handleKey = (event: React.KeyboardEvent) => {
        const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10, Home: -Infinity, End: Infinity };
        if (event.key === "Escape") setChosen(null);
        if (!(event.key in steps)) return;
        event.preventDefault();
        setChosen(Math.min(times.length - 1, Math.max(0, (active ?? times.length - 1) + steps[event.key])));
    };

    const shown = active ?? times.length - 1;
    const left = active === null ? 0 : toX(times[active], scale) * 100;

    return (
        <div className={cn("@container flex gap-3 pb-7 pt-2 text-xs tabular-nums", className)}>
            <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={times.length - 1} aria-valuenow={shown}
                aria-valuetext={isBrowser ? `${formatTime(times[shown])}: ${series.map(({ name, values }) => `${name} ${formatValue(values[shown])}`).join(", ")}` : undefined}
                className="relative min-w-0 flex-1 cursor-crosshair touch-pan-y select-none rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onPointerDown={point} onPointerMove={point} onPointerLeave={() => setChosen(null)} onPointerCancel={() => setChosen(null)} onKeyDown={handleKey} onBlur={() => setChosen(null)}>
                <Lines {...scale} times={times} series={series} rows={ticks.length} isFilled={isFilled} />

                {isFilled && <span aria-hidden className="pointer-events-none absolute -right-1 -mt-1 size-2 animate-in rounded-full ring-4 ring-current/20 delay-500 duration-300 fade-in-0 fill-mode-both motion-reduce:animate-none" style={{ top: `${toY(series[0].values.at(-1)!, scale) * 100}%`, color: series[0].color, backgroundColor: "currentColor" }} />}
                {placed.map(({ id, type, index }) => (
                    <span key={id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${toX(times[index], scale) * 100}%`, top: `${toY(series[0].values[index], scale) * 100}%` }}>
                        <MarkerShape type={type} />
                    </span>
                ))}

                {active !== null && (
                    <div aria-hidden className="pointer-events-none">
                        <div className="absolute inset-y-0 w-px bg-muted-foreground/60" style={{ left: `${left}%` }} />
                        {series.map(({ id, color, values }) => (
                            <span key={id} className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card" style={{ left: `${left}%`, top: `${toY(values[active], scale) * 100}%`, backgroundColor: color }} />
                        )).reverse()}
                        <div className={cn("absolute top-0 z-10 space-y-1 whitespace-nowrap rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-lg shadow-black/25", left > 50 ? "-translate-x-[calc(100%+0.75rem)]" : "translate-x-3")} style={{ left: `${left}%` }}>
                            <p className="opacity-75">{formatTime(times[active])}</p>
                            {series.map(({ id, name, color, dash, values }) => (
                                <p key={id} className="flex items-center gap-2">
                                    {series.length > 1 && <LineKey color={color} dash={dash} />}
                                    <span className="text-sm font-semibold">{formatValue(values[active])}</span>
                                    {series.length > 1 && <span className="opacity-75">{name}</span>}
                                </p>
                            ))}
                            {notes.map(({ id, text }) => <p key={id}>{text}</p>)}
                        </div>
                    </div>
                )}

                {isBrowser && (
                    <div aria-hidden className="absolute inset-x-0 top-full mt-2.5 text-muted-foreground">
                        {timeTicks(first, last).map((time) => {
                            const at = toX(time, scale) * 100;
                            //labels at the edges would stick out
                            return <span key={time} className={cn("absolute whitespace-nowrap @max-md:even:hidden", at > 96 ? "-translate-x-full" : at > 4 && "-translate-x-1/2")} style={{ left: `${at}%` }}>{formatTimeTick(time, scale.span)}</span>;
                        })}
                    </div>
                )}
            </div>
            <div aria-hidden className="flex flex-col-reverse justify-between text-muted-foreground">
                {formatAxis(ticks).map((text) => <span key={text} className="flex h-0 items-center">{text}</span>)}
            </div>
        </div>
    );
}
