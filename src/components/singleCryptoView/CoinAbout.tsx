import { Coin } from "@/types";
import { formatAmount, formatUpdatedAt, formatUsd } from "@/lib/formatUsd";
import { SITE_URL } from "@/lib/site";

//server-rendered answers about one coin, built only from its market data so nothing is made up
export function coinFaq(coin: Coin, updatedAt: number) {
    const asOf = formatUpdatedAt(updatedAt);
    const direction = coin.change24h >= 0 ? "up" : "down";
    return [
        {
            question: `What is the price of ${coin.name} today?`,
            answer: `As of ${asOf}, one ${coin.name} (${coin.symbol}) is worth ${formatUsd(coin.priceUsd)}, ${direction} ${Math.abs(coin.change24h).toFixed(2)}% over the last 24 hours.`,
        },
        {
            question: `What is ${coin.name}'s market cap?`,
            answer: `${coin.name}'s market capitalization is ${formatUsd(coin.marketCap, true)}, which ranks it #${coin.rank} among cryptocurrencies by market cap.`,
        },
        {
            question: `How much ${coin.name} is in circulation?`,
            answer: `About ${formatAmount(coin.supply)} ${coin.symbol} are in circulation.`,
        },
        {
            question: `How much ${coin.name} was traded in the last 24 hours?`,
            answer: `${formatUsd(coin.volume24h, true)} of ${coin.name} was traded in the last 24 hours.`,
        },
    ];
}

export default function CoinAbout({ coin, updatedAt }: { coin: Coin; updatedAt: number }) {
    const faq = coinFaq(coin, updatedAt);
    const jsonLd = [
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map(({ question, answer }) => ({
                "@type": "Question",
                name: question,
                acceptedAnswer: { "@type": "Answer", text: answer },
            })),
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Crypto prices", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: coin.name, item: `${SITE_URL}/coin/${encodeURIComponent(coin.id)}` },
            ],
        },
    ];

    return (
        <section aria-labelledby="coin-about" className="mt-14 max-w-3xl space-y-6">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
            <h2 id="coin-about" className="display text-2xl">{coin.name} price and market data</h2>
            <dl className="space-y-5">
                {faq.map(({ question, answer }) => (
                    <div key={question}>
                        <dt className="font-medium">{question}</dt>
                        <dd className="mt-1 text-sm text-muted-foreground">{answer}</dd>
                    </div>
                ))}
            </dl>
            <p className="text-xs text-muted-foreground">Prices are in US dollars, from CoinGecko, updated {formatUpdatedAt(updatedAt)}.</p>
        </section>
    );
}
