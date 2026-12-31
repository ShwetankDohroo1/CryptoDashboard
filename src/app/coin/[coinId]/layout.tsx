import type { Metadata } from 'next';
import { coinIdSchema } from '@/lib/coinId';
import { getCoin } from '@/lib/coingecko';
import { SITE_NAME } from '@/lib/site';
import { formatUsd as usd } from '@/lib/formatUsd';

type Props = { params: Promise<{ coinId: string }> };

//goes through the cached CoinGecko client, so it usually costs no extra request
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { coinId } = await params;
    let path = `/coin/${encodeURIComponent(coinId)}`;
    let coin;
    if (!coinIdSchema.safeParse(coinId).success) return { title: 'Coin not found' };
    try {
        coin = (await getCoin(coinId, { acceptAge: Infinity }))?.value;
    }
    catch {
        //CoinGecko is down or rate limited, the coin may still exist
        return { title: 'Coin', alternates: { canonical: path.toLowerCase() } };
    }
    if (!coin) {
        return { title: 'Coin not found', robots: { index: false, follow: true } };
    }
    path = `/coin/${encodeURIComponent(coin.id)}`;

    const title = `${coin.name} (${coin.symbol}) Price, Chart and Market Cap`;
    const description = `${coin.name} (${coin.symbol}) is trading at ${usd(coin.priceUsd)}, ${coin.change24h >= 0 ? 'up' : 'down'} ${Math.abs(coin.change24h).toFixed(2)}% in 24 hours. Market cap ${usd(coin.marketCap, true)}, rank #${coin.rank}. See the price chart and set alerts on ${SITE_NAME}.`;

    return {
        title,
        description,
        alternates: { canonical: path },
        //nested objects replace the root layout's, so repeat the shared image and card
        openGraph: { title, description, url: path, images: '/opengraph-image' },
        twitter: { card: 'summary_large_image', title, description },
    };
}

export default function CoinLayout({ children }: { children: React.ReactNode }) {
    return children;
}
