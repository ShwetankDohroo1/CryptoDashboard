import { notFound, permanentRedirect } from "next/navigation";
import PageShell from "@/components/PageShell";
import CoinAbout from "@/components/singleCryptoView/CoinAbout";
import CoinView from "@/components/singleCryptoView/CoinView";
import { coinIdSchema } from "@/lib/coinId";
import { getCoin, getCoinHistory } from "@/lib/coingecko";
import { ifQuick } from "@/lib/ifQuick";
import { loadMyPortfolio } from "@/lib/loadPortfolio";

type Props = { params: Promise<{ coinId: string }> };

//fetches on the server so that the name, price and answers are in the HTML crawlers receive.
//Rendered per request, prices come from the CoinGecko cache: storing a page for every address people try would fill the disk
export default async function CoinPage({ params }: Props) {
    const { coinId } = await params;
    if (!coinIdSchema.safeParse(coinId).success) notFound();

    let result: Awaited<ReturnType<typeof getCoin>> | undefined;
    try {
        result = await getCoin(coinId, { acceptAge: Infinity });
    }
    catch {
        //CoinGecko is down or rate limited, let the browser try again
        result = undefined;
    }
    if (result === null) notFound();
    //CoinGecko ignores case, so /coin/BITCOIN finds bitcoin: send it to the one real URL
    if (result && result.value.id !== coinId) permanentRedirect(`/coin/${encodeURIComponent(result.value.id)}`);

    //the week comes from the cache for almost every coin
    const [history, portfolio] = await Promise.all([result && ifQuick(getCoinHistory(coinId, "7d")), loadMyPortfolio()]);
    return (
        <PageShell>
            <CoinView coinId={coinId} initial={result && { coin: result.value, updatedAt: result.fetchedAt }} history={history ?? undefined} portfolio={portfolio} />
            {result && <CoinAbout coin={result.value} updatedAt={result.fetchedAt} />}
        </PageShell>
    );
}
