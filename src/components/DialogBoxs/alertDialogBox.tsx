"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateAlert } from "@/hooks/useAlerts";
import { useLast } from "@/hooks/useLast";
import { useCurrency } from "@/lib/currency";
import { formatUsd } from "@/lib/formatUsd";
import { errorMessage } from "@/lib/http";
import { Coin } from "@/types";

//open while there is a coin. Targets are in dollars, in another currency they would move with its exchange rate
type Props = { coin: Coin | null; onClose: () => void };

const AlertForm = ({ coin, onClose }: { coin: Coin; onClose: () => void }) => {
    const [target, setTarget] = useState("");
    const { mutate, isPending } = useCreateAlert();
    const { shown, formatPrice } = useCurrency();
    const value = Number(target);
    //above the price now means waiting for a rise, so there is no need to ask for the direction
    const condition = value >= coin.priceUsd ? ">=" as const : "<=" as const;

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        mutate({ coinId: coin.id, condition, value }, {
            onSuccess: () => {
                toast.success(`Alert set for ${coin.name}`);
                onClose();
            },
            onError: (err) => toast.error(errorMessage(err)),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="alert-price">Target price (USD)</Label>
                <Input id="alert-price" type="number" inputMode="decimal" step="any" min="0" value={target} onChange={(e) => setTarget(e.target.value)} aria-describedby="alert-hint" className="tabular-nums" />
                <div className="grid grid-cols-4 gap-2 pt-1">
                    {[-10, -5, 5, 10].map((percent) => (
                        <Button key={percent} type="button" size="sm" variant="secondary" className="px-0" onClick={() => setTarget(String(Number((coin.priceUsd * (1 + percent / 100)).toPrecision(5))))}>
                            {percent > 0 ? "+" : "−"}{Math.abs(percent)}%
                        </Button>
                    ))}
                </div>
            </div>
            <p id="alert-hint" className="text-sm text-muted-foreground">
                {value > 0 ? `You'll be told when ${coin.name} ${condition === ">=" ? "rises" : "falls"} to ${formatUsd(value)}${shown === "USD" ? "" : `, today that is ${formatPrice(value)}`}.` : "Checked every minute while this site is open."}
            </p>
            <Button type="submit" size="lg" className="w-full" disabled={!(value > 0) || isPending}>{isPending ? "Saving…" : "Set alert"}</Button>
        </form>
    );
};

const AlertDialog = ({ coin, onClose }: Props) => {
    const shown = useLast(coin);
    return (
        <Dialog open={!!coin} onClose={onClose} title="Set a price alert" description={shown && `${shown.name} is at ${formatUsd(shown.priceUsd)} now.`}>
            {shown && <AlertForm key={shown.id} coin={shown} onClose={onClose} />}
        </Dialog>
    );
};
export default AlertDialog;
