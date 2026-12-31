"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { Link2, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import LabChart from "@/components/Lab/LabChart";
import { labColumns, ResultsSkeleton } from "@/components/Lab/lab-skeleton";
import LuckCard from "@/components/Lab/LuckCard";
import ResultsTable from "@/components/Lab/ResultsTable";
import SettingInput from "@/components/Lab/SettingInput";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import StateMessage from "@/components/ui/state-message";
import { useCoinHistory, useTopCoins } from "@/hooks/useMarket";
import { DEFAULT_SETTINGS, LabSettings, runBacktest, toDaily } from "@/lib/backtest";
import { readSettings, SETTINGS, writeSettings } from "@/lib/labSettings";
import { cn } from "@/lib/utils";
import { STRATEGIES } from "./strategies";

//less than this is not enough to say anything
const MIN_DAYS = 60;

export default function LabView() {
    const params = useSearchParams();
    //phones hide the settings, so that the result is on the first screen
    const [isOpen, setIsOpen] = useState(false);
    const [{ coinId, settings }, setLab] = useState(() => readSettings(params));
    const { data: market } = useTopCoins();
    const { data: points, isError, isFetching, refetch } = useCoinHistory(coinId, "1y");

    const coins = market?.coins ?? [];
    const name = coins.find((coin) => coin.id === coinId)?.name ?? coinId;

    const change = (nextCoinId: string, nextSettings: LabSettings) => {
        setLab({ coinId: nextCoinId, settings: nextSettings });
        window.history.replaceState(null, "", writeSettings(nextCoinId, nextSettings));
    };

    //typing stays fast, the results follow
    const deferred = useDeferredValue(settings);
    const daily = useMemo(() => toDaily(points ?? []), [points]);
    const results = useMemo(() => (daily.length >= MIN_DAYS ? STRATEGIES.map(({ id }) => runBacktest(id, daily, deferred)) : []), [daily, deferred]);

    const handleShare = async () => {
        try {
            await navigator.clipboard.writeText(new URL(writeSettings(coinId, settings), window.location.href).href);
            toast.success("Link copied");
        }
        catch {
            toast.error("Couldn't copy. You can copy the address of this page instead.");
        }
    };

    const renderResults = () => {
        if (!points && isError && !isFetching) {
            return <StateMessage title="Couldn't load the past prices" description="The price service may be busy. Wait a minute, then try again." onRetry={refetch} />;
        }
        if (!points) return <ResultsSkeleton />;
        if (!results.length) {
            return <StateMessage title={`${name} is too new`} description={`There are only ${daily.length} days of prices, and a fair test needs at least ${MIN_DAYS}. Choose another coin.`} />;
        }
        return (
            <div className="space-y-6">
                <LabChart name={name} results={results} />
                <ResultsTable results={results} />
                <LuckCard results={results} days={daily.length} />
                <p className="text-sm text-muted-foreground">
                    One year and one coin prove nothing about the next year. The coins to choose from are the largest ones today, so coins that failed along the way are missing, which makes every strategy look better than it was. This is not financial advice.
                </p>
            </div>
        );
    };

    return (
        <div className={labColumns}>
            <section aria-label="Settings" className="flex flex-col gap-5 panel p-5 lg:sticky lg:top-22">
                <div className="space-y-2">
                    <Label htmlFor="lab-coin">Coin</Label>
                    <Select id="lab-coin" value={coinId} onChange={(e) => change(e.target.value, settings)}>
                        {!coins.some((coin) => coin.id === coinId) && <option value={coinId}>{name}</option>}
                        {coins.map((coin) => <option key={coin.id} value={coin.id}>{coin.name} ({coin.symbol})</option>)}
                    </Select>
                </div>
                <Button variant="secondary" className="w-full lg:hidden" aria-expanded={isOpen} aria-controls="lab-settings" onClick={() => setIsOpen(!isOpen)}>
                    <SlidersHorizontal /> {isOpen ? "Hide settings" : "Change amount, fees and rules"}
                </Button>
                <div id="lab-settings" className={cn("grid items-end gap-x-4 gap-y-5 sm:max-lg:grid-cols-2", !isOpen && "max-lg:hidden")}>
                    {SETTINGS.map((info) => (
                        <SettingInput key={info.key} info={info} value={settings[info.key]} onChange={(value) => change(coinId, { ...settings, [info.key]: value })} />
                    ))}
                </div>
                <div className={cn("flex flex-wrap gap-2", !isOpen && "max-lg:hidden")}>
                    <Button variant="secondary" size="sm" onClick={handleShare}><Link2 /> Copy link</Button>
                    <Button variant="ghost" size="sm" onClick={() => change(coinId, DEFAULT_SETTINGS)}><RotateCcw /> Reset</Button>
                </div>
            </section>
            <div className="min-w-0">{renderResults()}</div>
        </div>
    );
}
