import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import CoinLink from "@/components/ui/coin-link";
import CoinLogo from "@/components/ui/coin-logo";
import LocalTime from "@/components/ui/local-time";
import { conditionText } from "@/hooks/useAlerts";
import { useCurrency } from "@/lib/currency";
import { formatPercent } from "@/lib/formatUsd";
import { PriceAlert } from "@/types";

type Props = { alert: PriceAlert; onRemove: () => void; onRestart: () => void };

//one alert: the target, and how far away it is
const AlertCard = ({ alert, onRemove, onRestart }: Props) => {
    const { formatPrice } = useCurrency();
    const { coin, coinId, condition, value, isActive, triggeredAt } = alert;
    const name = coin?.name ?? coinId;
    const price = coin?.priceUsd;
    return (
        <li className="flex flex-col panel p-5">
            <div className="flex items-center gap-3">
                {coin && <CoinLogo coin={coin} size={32} />}
                <CoinLink coinId={coinId} className="min-w-0 truncate rounded-sm font-semibold outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{name}</CoinLink>
                <Button variant="ghost" size="icon" className="-mr-2 ml-auto text-muted-foreground" aria-label={`Remove ${name} alert`} title="Remove alert" onClick={onRemove}><Trash2 /></Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{condition === ">=" ? "Rises to" : "Falls to"} <span className="sr-only">({conditionText[condition]})</span></p>
            <p className="text-2xl font-semibold tabular-nums">{formatPrice(value)}</p>
            <div className="mt-4 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                {isActive
                    ? <p className="tabular-nums">{price ? <><span className="text-muted-foreground">Now {formatPrice(price)}, needs</span> <span className="font-semibold">{formatPercent((value / price - 1) * 100, 1)}</span></> : <span className="text-muted-foreground">The price is missing right now</span>}</p>
                    : (
                        <>
                            <p className="text-muted-foreground">{triggeredAt ? <>Reached <LocalTime time={triggeredAt} /></> : "Turned off"}</p>
                            <Button variant="secondary" size="sm" aria-label={`Turn the ${name} alert back on`} onClick={onRestart}><RotateCcw /> Turn on</Button>
                        </>
                    )}
            </div>
        </li>
    );
};
export default AlertCard;
