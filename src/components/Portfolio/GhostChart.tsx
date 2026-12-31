import LineChart from "@/components/ui/line-chart";
import { Portfolio } from "@/types";
import { ghostSeries } from "./ghosts";

//the user against both ghosts, hour by hour over the last 7 days
export default function GhostChart({ portfolio, className }: { portfolio: Portfolio; className?: string }) {
    const { history } = portfolio;
    const series = ghostSeries(portfolio);
    if (series) return <LineChart label="Your portfolio and your ghosts over the last 7 days" times={history!.map(({ time }) => time)} series={series} isFilled className={className} />;
    return (
        <p className="my-auto max-w-72 self-center py-10 text-center text-sm text-muted-foreground">
            {history ? "You and your ghosts just started. The lines begin an hour after your first trade." : "The past prices of one of your coins are missing, so this can't be drawn right now."}
        </p>
    );
}
