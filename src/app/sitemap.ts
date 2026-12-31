import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getTopCoins } from '@/lib/coingecko';
import { SITE_URL } from '@/lib/site';

//lists the same cached top 100 the home page shows
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    //not during the build, which has no prices and no database
    await connection();
    const coins = await getTopCoins().then(({ value }) => value, () => []);
    const now = new Date();

    return [
        { url: SITE_URL, lastModified: now, changeFrequency: 'hourly', priority: 1 },
        { url: `${SITE_URL}/lab`, changeFrequency: 'monthly', priority: 0.9 },
        { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.5 },
        ...coins.map((coin) => ({
            url: `${SITE_URL}/coin/${encodeURIComponent(coin.id)}`,
            lastModified: now,
            changeFrequency: 'hourly' as const,
            priority: 0.8,
        })),
    ];
}
