import type { Metadata } from "next";
import { Suspense } from "react";
import { LabSkeleton } from "@/components/Lab/lab-skeleton";
import LabView from "@/components/Lab/LabView";
import PageShell from "@/components/PageShell";

const title = "Strategy Lab: Test Crypto Investing Strategies on Past Prices";
const description = "Replay a lump sum, a monthly SIP, buying the dips and trend following on a year of real crypto prices. See the return, the worst fall, and whether the timing was skill or luck.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/lab" },
    openGraph: { title, description, url: "/lab", images: "/opengraph-image" },
};

export default function LabPage() {
    return (
        <PageShell title="Strategy Lab" description="Four ways to invest the same money, replayed on the past year of real prices. Strategies only ever see prices from before the day they act on.">
            {/* the settings are in the address, which is only known in the browser */}
            <Suspense fallback={<LabSkeleton />}>
                <LabView />
            </Suspense>
        </PageShell>
    );
}
