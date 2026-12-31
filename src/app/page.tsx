import { connection } from "next/server";
import MarketView from "@/components/MarketView";
import PageShell from "@/components/PageShell";
import { getGlobalStats, getTopCoins } from "@/lib/coingecko";
import { ifQuick } from "@/lib/ifQuick";
import { loadMyFavorites } from "@/lib/loadFavorites";
import { loadMyPortfolio } from "@/lib/loadPortfolio";

//only without any saved prices, on the very first visit: worth a short wait, then the page goes out with placeholders
const FIRST_PRICES_MS = 1500;

//fetches on the server so that the prices are in the HTML crawlers receive, and nothing has to load after the page is shown
export default async function HomePage() {
    //rendered per request: prices come from the CoinGecko cache, a page from the build would show old ones
    await connection();
    const [coins, stats, portfolio, favorites] = await Promise.all([ifQuick(getTopCoins({ acceptAge: Infinity }), FIRST_PRICES_MS), ifQuick(getGlobalStats()), loadMyPortfolio(), loadMyFavorites()]);
    return (
        <PageShell>
            <MarketView market={coins ? { coins: coins.value, updatedAt: coins.fetchedAt } : undefined} stats={stats} portfolio={portfolio} favorites={favorites} />
        </PageShell>
    );
}
