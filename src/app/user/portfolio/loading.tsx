import PageShell from "@/components/PageShell";
import PortfolioSkeleton from "@/components/Portfolio/portfolio-skeleton";

export default function PortfolioLoading() {
    return (
        <PageShell title="Your Portfolio">
            <PortfolioSkeleton />
        </PageShell>
    );
}
