"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLast } from "@/hooks/useLast";
import { useTrade } from "@/hooks/usePortfolio";
import { useCurrency } from "@/lib/currency";
import { formatQuantity } from "@/lib/formatUsd";
import { errorMessage } from "@/lib/http";
import { maxBuyQuantity, roundQuantity } from "@/lib/portfolio";
import { Coin, TradeType } from "@/types";

type FormProps = { type: TradeType; coin: Coin; cash: number; held: number; onClose: () => void };
//open while there is a type
type Props = Omit<FormProps, "type"> & { type: TradeType | null };

const SHARES = [25, 50, 100];
const SMALLEST = 0.00000001;

const TradeForm = ({ type, coin, cash, held, onClose }: FormProps) => {
    const isBuy = type === "buy";
    const max = isBuy ? maxBuyQuantity(cash, coin.priceUsd) : held;
    const { formatMoney } = useCurrency();
    const { mutate, isPending } = useTrade();
    const [text, setText] = useState("");
    //mistakes are shown after the first try, not while someone is still typing
    const [isChecked, setIsChecked] = useState(false);

    const quantity = Number(text);
    const problem = !(quantity >= SMALLEST) ? "Enter a quantity above 0"
        : quantity <= max ? null
            : isBuy ? `Your cash is enough for ${formatQuantity(max)} ${coin.symbol}` : `You only have ${formatQuantity(held)} ${coin.symbol} to sell`;
    const error = isChecked ? problem : null;

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        setIsChecked(true);
        if (problem) return;
        mutate({ type, coinId: coin.id, quantity, expectedPrice: coin.priceUsd }, {
            onSuccess: (trade) => {
                toast.success(`${isBuy ? "Bought" : "Sold"} ${formatQuantity(trade.quantity)} ${coin.symbol} for ${formatMoney(trade.total)}`);
                onClose();
            },
            onError: (err) => toast.error(errorMessage(err)),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input id="quantity" type="number" inputMode="decimal" step="any" min="0" className="tabular-nums" value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!error} aria-describedby="quantity-hint" />
                <p id="quantity-hint" role={error ? "alert" : undefined} className={error ? "text-sm text-loss" : "text-sm tabular-nums text-muted-foreground"}>
                    {error ?? (isBuy ? `You have ${formatMoney(cash)} in virtual cash` : `You have ${formatQuantity(held)} ${coin.symbol}`)}
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1">
                    {SHARES.map((share) => (
                        <Button key={share} type="button" size="sm" variant="secondary" disabled={max <= 0} onClick={() => setText(String(share === 100 ? max : roundQuantity(max * share / 100)))}>
                            {share === 100 ? (isBuy ? "Max" : "All") : `${share}%`}
                        </Button>
                    ))}
                </div>
            </div>
            <p className="flex items-baseline justify-between gap-4 border-t pt-4 text-sm text-muted-foreground">
                {isBuy ? "Total" : "You get"} <span className="text-xl font-semibold tabular-nums text-foreground">{formatMoney(quantity > 0 ? quantity * coin.priceUsd : 0)}</span>
            </p>
            <Button type="submit" size="lg" className="w-full" disabled={isPending}>{isPending ? "One moment…" : `${isBuy ? "Buy" : "Sell"} ${coin.symbol}`}</Button>
        </form>
    );
};

const TradeCoinDialog = ({ type, ...props }: Props) => {
    const { formatPrice } = useCurrency();
    const { coin, onClose } = props;
    const shown = useLast(type);
    return (
        <Dialog open={!!type} onClose={onClose} title={`${shown === "sell" ? "Sell" : "Buy"} ${coin.name}`} description={`${formatPrice(coin.priceUsd)} per ${coin.symbol}. This is a simulation, no real money is involved.`}>
            {shown && <TradeForm key={shown} type={shown} {...props} />}
        </Dialog>
    );
};
export default TradeCoinDialog;
