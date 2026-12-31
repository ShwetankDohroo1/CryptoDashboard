"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrency } from "@/lib/currency";
import { Coin } from "@/types";

const round = (value: number, digits: number) => String(Number(value.toFixed(digits)));

//turns an amount of the coin into money and back, whichever side was typed last stays as it is
export default function Converter({ coin }: { coin: Coin }) {
    const { shown, rate } = useCurrency();
    const [input, setInput] = useState<{ side: "coin" | "money"; value: string }>({ side: "coin", value: "1" });
    const price = coin.priceUsd * rate;
    if (!price) return null;

    const amount = Number(input.value);
    const other = input.value === "" || !Number.isFinite(amount) ? "" : input.side === "coin" ? round(amount * price, price < 1 ? 6 : 2) : round(amount / price, 8);
    const sides = [
        { side: "coin" as const, label: coin.symbol },
        { side: "money" as const, label: shown },
    ];

    return (
        <section className="panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Convert {coin.symbol} to {shown}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {sides.map(({ side, label }) => (
                    <div key={side} className="space-y-2">
                        <Label htmlFor={`convert-${side}`}>{label}</Label>
                        <Input id={`convert-${side}`} type="number" inputMode="decimal" min="0" step="any" className="tabular-nums"
                            value={input.side === side ? input.value : other} onChange={(e) => setInput({ side, value: e.target.value })} />
                    </div>
                ))}
            </div>
        </section>
    );
}
