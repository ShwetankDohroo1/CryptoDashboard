import PageShell from "@/components/PageShell";
import PortfolioView from "@/components/Portfolio/PortfolioView";
import { loadMyPortfolio } from "@/lib/loadPortfolio";

export default async function PortfolioPage() {
    return (
        <PageShell title="Your Portfolio">
            <PortfolioView initial={await loadMyPortfolio()} />
        </PageShell>
    );
}
