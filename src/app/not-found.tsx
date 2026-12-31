import type { Metadata } from "next";
import PageShell from "@/components/PageShell";
import StateMessage from "@/components/ui/state-message";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
    return (
        <PageShell>
            <StateMessage title="Page not found" description="This page or coin doesn't exist. Coins use their CoinGecko ID, for example /coin/bitcoin." action={{ href: "/", label: "Browse coins" }} />
        </PageShell>
    );
}
