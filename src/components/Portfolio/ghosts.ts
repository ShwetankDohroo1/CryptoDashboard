import { Series } from "@/components/ui/line-chart";
import { Portfolio } from "@/types";

type Line = Omit<Series, "values">;

//the same in every chart: the user is a solid line in the accent, ghosts are pale and dashed
export const YOU: Line = { id: "you", name: "You", color: "var(--primary)", width: 2.5 };
export const BITCOIN_GHOST: Line = { id: "bitcoin", name: "Bitcoin ghost", color: "var(--foreground)", dash: "7 6", width: 1.5 };
export const NEVER_SOLD_GHOST: Line = { id: "neverSold", name: "Never-sold ghost", color: "var(--muted-foreground)", dash: "1 5" };

//layout of GhostPanel, here because its skeleton is rendered on the server.
//The numbers are in one row above the chart, phones show the chart right below the first one
export const ghostPanel = {
    frame: "field grid gap-x-10 gap-y-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,2fr)]",
    chart: "flex min-w-0 flex-col lg:order-last lg:col-span-2",
    chartSize: "h-64 sm:h-80",
    ghosts: "grid content-start gap-x-10 gap-y-5 max-lg:border-t max-lg:pt-6 sm:grid-cols-2",
};

//cash and coins together, null when a price is missing because the total would be wrong
export const totalValue = ({ cash, holdings }: Portfolio): number | null =>
    holdings.every(({ coin }) => coin?.priceUsd) ? holdings.reduce((sum, { quantity, coin }) => sum + quantity * coin!.priceUsd, cash) : null;

//a difference below this share of the starting cash is not worth a verdict
export const isTie = (difference: number, { startingCash }: Portfolio) => Math.abs(difference) < startingCash * 0.0005;

//null until there are two points to draw a line between
export function ghostSeries({ history, ghostHistory }: Portfolio): Series[] | null {
    if (!history || history.length < 2) return null;
    const you = { ...YOU, values: history.map(({ price }) => price) };
    if (!ghostHistory) return [you];
    return [you, { ...BITCOIN_GHOST, values: ghostHistory.bitcoin }, { ...NEVER_SOLD_GHOST, values: ghostHistory.neverSold }];
}

export const tone = (value: number) => (value < 0 ? "text-loss" : value > 0 ? "text-gain" : "");
