import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SettingInfo } from "@/lib/labSettings";

type Props = { info: SettingInfo; value: number; onChange: (value: number) => void };

//a number field that can be empty or wrong while typing, only valid numbers are passed on
export default function SettingInput({ info: { key, label, unit, min, max, step }, value, onChange }: Props) {
    const [text, setText] = useState<string | null>(null);
    const isValid = (input: string) => input.trim() !== "" && Number(input) >= min && Number(input) <= max;
    const isWrong = text !== null && !isValid(text);

    return (
        <div className="space-y-2">
            <Label htmlFor={`lab-${key}`}>{label}</Label>
            <div className="relative">
                <Input id={`lab-${key}`} type="number" inputMode="decimal" min={min} max={max} step={step} className="pr-14 tabular-nums"
                    value={text ?? value} aria-invalid={isWrong} aria-describedby={isWrong ? `lab-${key}-error` : undefined}
                    onChange={(e) => {
                        setText(e.target.value);
                        if (isValid(e.target.value)) onChange(Number(e.target.value));
                    }}
                    //shows the value that is really used again
                    onBlur={() => setText(null)} />
                <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>
            </div>
            {isWrong && <p id={`lab-${key}-error`} className="text-xs text-loss">Use a number from {min} to {max.toLocaleString("en-US")}</p>}
        </div>
    );
}
