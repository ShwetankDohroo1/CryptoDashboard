//the arithmetic behind the charts: where the labels go, which point is meant, and how to leave points out
import { PricePoint } from "@/types";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const MAX_TIME_TICKS = 8;

//round values that include the lowest and the highest one, so the first and the last are the edges of the chart
export function valueTicks(low: number, high: number, count = 4): number[] {
    if (low === high) {
        const margin = Math.abs(low) * 0.01 || 1;
        return valueTicks(low - margin, high + margin, count);
    }
    const rough = (high - low) / count;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5].map((factor) => factor * power).find((value) => value >= rough) ?? 10 * power;
    const first = Math.floor(low / step);
    const last = Math.ceil(high / step);
    //without rounding there would be labels like 0.30000000000000004
    return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

//midnights, full hours or first days of a month in the timezone of the visitor, at most eight
export function timeTicks(first: number, last: number): number[] {
    const span = last - first;
    const start = new Date(first);
    const [year, month, day] = [start.getFullYear(), start.getMonth(), start.getDate()];
    //through the calendar instead of adding milliseconds, days have 23 or 25 hours when the clocks change
    let at: (i: number) => number;
    if (span > 182 * DAY) at = (i) => new Date(year, month + i, 1).getTime();
    else if (span > 2 * DAY) at = (i) => new Date(year, month, day + i).getTime();
    else at = (i) => new Date(year, month, day, i).getTime();

    const ticks: number[] = [];
    for (let i = 0; at(i) <= last; i++) if (at(i) >= first) ticks.push(at(i));
    const every = Math.ceil(ticks.length / MAX_TIME_TICKS);
    return ticks.filter((_, i) => i % every === 0);
}

export function formatTimeTick(time: number, span: number): string {
    if (span > 182 * DAY) return new Date(time).toLocaleDateString(undefined, { month: "short", year: "numeric" });
    if (span > 10 * DAY) return new Date(time).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    if (span > 2 * DAY) return new Date(time).toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
    return new Date(time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

//index of the time that is closest, times are sorted
export function nearestIndex(times: number[], time: number): number {
    let low = 0;
    let high = times.length - 1;
    while (low < high) {
        const middle = (low + high) >> 1;
        if (times[middle] < time) low = middle + 1;
        else high = middle;
    }
    return low > 0 && time - times[low - 1] < times[low] - time ? low - 1 : low;
}

//keeps the points that matter for the shape of the line, so that a peak doesn't get lost (largest triangle three buckets)
export function thinOut(points: PricePoint[], max: number): PricePoint[] {
    if (points.length <= max || max < 3) return points;
    const kept = [points[0]];
    const size = (points.length - 2) / (max - 2);
    for (let bucket = 0; bucket < max - 2; bucket++) {
        const from = 1 + Math.floor(bucket * size);
        const to = 1 + Math.floor((bucket + 1) * size);
        const next = points.slice(to, Math.min(points.length, 1 + Math.floor((bucket + 2) * size)));
        const nextTime = next.reduce((sum, { time }) => sum + time, 0) / next.length;
        const nextPrice = next.reduce((sum, { price }) => sum + price, 0) / next.length;
        const last = kept.at(-1)!;

        let best = points[from];
        let largest = -1;
        for (let i = from; i < to; i++) {
            const area = Math.abs((last.time - nextTime) * (points[i].price - last.price) - (last.time - points[i].time) * (nextPrice - last.price));
            if (area > largest) [largest, best] = [area, points[i]];
        }
        kept.push(best);
    }
    return [...kept, points.at(-1)!];
}
