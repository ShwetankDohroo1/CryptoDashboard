import Link from "next/link";

//shared footer: data source, disclaimer and the about page
export default function SiteFooter() {
    return (
        <footer>
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 border-t py-6 text-xs text-muted-foreground sm:px-6 lg:px-8">
                <p>
                    Market data from{" "}
                    <a href="https://www.coingecko.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">CoinGecko</a>.
                    {" "}Trades are simulated. Nothing here is financial advice.
                </p>
                <Link href="/about" className="underline underline-offset-2 hover:text-foreground">About CryptoDash</Link>
            </div>
        </footer>
    );
}
