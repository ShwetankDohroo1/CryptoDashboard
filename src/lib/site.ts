//public address of the site, used for absolute links in metadata, the sitemap and robots.txt. Read during the build
export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
export const SITE_NAME = "CryptoDash";
export const SITE_DESCRIPTION =
    "Practise crypto trading with virtual cash and find out what your decisions are worth: live prices for the top 100 coins, ghost portfolios that replay your trades, and a lab to test strategies on past prices.";
