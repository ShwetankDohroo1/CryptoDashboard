import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
    title: "About",
    description: `What ${SITE_NAME} is, how the ghost portfolios and the Strategy Lab work, and where the crypto prices come from.`,
    alternates: { canonical: "/about" },
};

const faq = [
    {
        question: `What is ${SITE_NAME}?`,
        answer: `${SITE_NAME} is a free place to practise crypto trading. You get $100,000 of virtual cash and real prices for the 100 largest cryptocurrencies. What makes it different is that it judges your decisions, not just your balance.`,
    },
    {
        question: "What are the ghosts?",
        answer: "Two portfolios that replay your own trades with one decision changed. The Bitcoin ghost buys Bitcoin whenever you buy something, and sells the same share when you sell. The never-sold ghost buys what you buy but keeps everything. The first shows whether your choice of coins was good, the second whether your selling was.",
    },
    {
        question: "What does the Strategy Lab do?",
        answer: "It replays four ways to invest on the past year of daily prices: everything at once, equal parts at fixed intervals (a SIP), buying after big falls, and following the trend. No strategy gets to see a price before the day it could have been known.",
    },
    {
        question: "How does the skill or luck test work?",
        answer: "A strategy that waits for the right moment is in the market on some days and out on others. The test keeps that exact pattern and starts it on every other day of the year. If the real result beats nearly all of them, the timing was good. If it lands in the middle, random dates would have done as well.",
    },
    {
        question: "Where do the prices come from, and how fresh are they?",
        answer: "All market data comes from the CoinGecko API and is refreshed about once a minute. Prices are in US dollars and can be shown in Indian rupees, euros or British pounds. Every page says when its prices were loaded.",
    },
    {
        question: "Is the trading real?",
        answer: "No. No money changes hands and nothing is sent to an exchange. Trades happen at the current price without fees, which real trades never do.",
    },
    {
        question: "Do I need an account?",
        answer: "No. The first time you save something, your browser gets a private key in a cookie, and your data belongs to that key. On the Profile page you can connect other devices, download your data or delete all of it.",
    },
    {
        question: "How do price alerts work?",
        answer: "Set a target price with the bell button on the page of a coin. Prices are checked every minute while the site is open in any tab. An alert tells you once and then turns off, and you can turn it back on.",
    },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
    })),
};

export default function AboutPage() {
    return (
        <PageShell title={`About ${SITE_NAME}`}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <div className="max-w-2xl space-y-9">
                {faq.map(({ question, answer }) => (
                    <section key={question}>
                        <h2 className="text-xl font-semibold">{question}</h2>
                        <p className="mt-2 text-muted-foreground">{answer}</p>
                    </section>
                ))}
                <p>
                    <Link href="/" className="font-medium underline underline-offset-2 hover:text-primary">Choose a coin and make your first trade</Link>
                </p>
            </div>
        </PageShell>
    );
}
