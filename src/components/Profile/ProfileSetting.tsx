import Segmented from "@/components/ui/segmented";
import { CURRENCIES } from "@/lib/currencies";
import { useCurrency } from "@/lib/currency";

const options = CURRENCIES.map((value) => ({ value, label: value }));

//the currency prices are shown in, saved in this browser
const ProfileSettings = () => {
    const { currency, setCurrency, shown, rate, isRateUnavailable } = useCurrency();
    return (
        <section className="flex flex-wrap items-center justify-between gap-4 panel p-5 sm:p-6">
            <div>
                <h2 id="currency-label" className="text-lg font-semibold">Display currency</h2>
                {shown !== "USD" && <p className="mt-1 text-sm tabular-nums text-muted-foreground">$1 is {new Intl.NumberFormat("en-US", { style: "currency", currency: shown }).format(rate)}</p>}
                {isRateUnavailable && <p className="mt-1 text-sm text-loss">The exchange rate couldn&apos;t be loaded, so prices are in dollars for now.</p>}
            </div>
            <Segmented labelledBy="currency-label" options={options} value={currency} onChange={setCurrency} />
        </section>
    );
};
export default ProfileSettings;
