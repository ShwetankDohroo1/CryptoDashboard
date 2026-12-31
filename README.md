# CryptoDash

**Practise crypto trading with virtual cash, then find out whether your decisions were any good.**

Most trading simulators show you a balance. A balance can't tell you if you were right: in a rising market everybody looks clever. CryptoDash compares each decision with what would have happened without it.

![Portfolio with ghost comparison](docs/portfolio.jpg)

*The screenshots use sample trades at real prices from December 2026.*

## What makes it different

### You and your ghosts

Two "ghost" portfolios replay your own trades with one decision changed:

- The **Bitcoin ghost** buys Bitcoin each time you buy something else, and sells the same share when you sell. The gap between you and it is the value of your *choice of coins*.
- The **never-sold ghost** buys what you buy and keeps everything. The gap is the value of your *selling*.

Each sale also gets its own verdict: "Good call, saved $186" or "Too early, missed $573".

### Strategy Lab, with a skill-or-luck test

The Lab replays four strategies (lump sum, monthly SIP, buying the dip, following the trend) on the past year of real prices, with fees. Every setting is in the URL, so a result can be shared as a link.

A good result is not proof of a good strategy, so the Lab also runs a **circular-shift permutation test**. It keeps the exact pattern of days in and out of the market, starts it on every other day of the year, and counts how many of those runs did worse. In this example, following the trend beat holding Bitcoin by more than 50 percentage points, and the test still says that 7% of random dates did just as well.

![Strategy Lab](docs/lab.jpg)

![Skill or luck test](docs/luck.jpg)

## Everything else

- **Market:** top 100 coins with live prices, 7-day sparklines, market totals, biggest movers, sorting by any column, search, favorites, list and grid view
- **Coin pages:** interactive chart from one day to one year, all-time high, supply, converter, your own position
- **Portfolio:** average cost, open and realized profit, hourly value of the last 7 days, CSV export
- **Price alerts** with optional desktop notifications, and **watchlists**
- **No sign-up:** data belongs to a private key in a cookie. A one-time code connects a second device
- **Your data is yours:** download it as JSON or delete all of it
- USD, INR, EUR and GBP. Works on phones, with a keyboard and with screen readers

![Market page](docs/market.jpg)

<img src="docs/mobile.jpg" alt="Coin page on a phone" width="300">

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, server components), React 19, TypeScript |
| UI | Tailwind CSS 4, Radix UI for dialogs, charts and tables written for this app |
| Data | TanStack Query, Zod |
| Database | SQLite through Node's built-in `node:sqlite`, no ORM and no native packages |
| Tests | Vitest: engine, API routes against a real temporary database, UI logic |
| Delivery | Docker (standalone build, non-root), GitHub Actions |
| Market data | [CoinGecko API](https://www.coingecko.com/en/api) |

## Run it

You need Node.js 24 or later.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The database is created by itself in `data/`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run check` | Lint, type check and tests |
| `npm run backup` | Copies the database and avatars to `backups/` while the app runs |

All settings are optional and explained in [.env.example](.env.example). A free CoinGecko demo key is worth having: without one, CoinGecko refuses requests much sooner.

## How it works

```
Browser ── TanStack Query ──► Route handlers (src/app/api)
                                │  route(): rate limit, origin check, session, errors
                                ├──► portfolio.ts, backtest.ts   pure functions, no I/O
                                ├──► db.ts ─────────► SQLite     users, trades, holdings, alerts, lists
                                └──► coingecko.ts ──► cache ──► CoinGecko
```

**The engine is pure.** Trades, ghosts and backtests are functions without I/O in `src/lib/portfolio.ts` and `src/lib/backtest.ts`. The same trade code checks the form in the browser and the order on the server, and the Lab runs entirely in the browser.

**No look-ahead.** Using a price before it was known is the classic way to make a backtest look too good. Strategies here are only handed the prices up to yesterday, so they can't get it wrong.

**The server decides the price.** The browser sends the price it showed, but only for comparison. If the real one moved by more than 1%, the trade is refused and the visitor looks again. Cash and holdings change in one database transaction.

**Fast by leaving things out.** Prices, charts and your portfolio are already in the HTML, so nothing has to load after the page appears. The charts are plain SVG drawn on the server, about 240 lines instead of a library, and dialogs are only fetched once the page has settled. Every page needs 200 KB of compressed JavaScript or less, and about 120 KB of that is React and Next.js.

**A small API budget.** CoinGecko's free tier is tight, so all requests go through one client. It caches answers, lets simultaneous visitors share one request, pauses after a 429, and falls back to the last good answer. Those answers are also saved in SQLite, so a restart doesn't begin with empty pages. Whatever is still missing has a placeholder with the size of the real thing, so nothing jumps when it arrives. When CoinGecko is slow, a page waits 200 ms at most and then shows the last prices with their time, while the new ones load. Trades always wait for the current price.

**Identity without accounts.** The first save creates a user and a random 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie. Only its SHA-256 hash is stored, so a leaked database contains no usable sessions.

**Other protections:** Content Security Policy and other security headers, origin checks on every write, rate limits, size limits while reading a body, image uploads checked by content, and error messages that never contain internals.

## Deploy

CryptoDash runs as **one process with a persistent disk**, because SQLite and the avatars are files.

```bash
SITE_URL=https://your-domain.example docker compose up -d --build
```

- The container listens on `127.0.0.1:3000`. Put a reverse proxy with HTTPS in front (Caddy, nginx, Traefik) that sets `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host`. The rate limits need the first one: without a proxy, clients can make up their address.
- `SITE_URL` is read during the build.
- `/api/health` is for uptime checks.
- Any host with a volume works. Serverless hosts such as Vercel would need a hosted database and file storage first.

## Limits worth knowing

- One year of daily prices for one coin is a small sample, and the coins on offer are the ones that survived. The Lab says so on the page.
- Practice trades have no fees or slippage. The Lab does charge fees.
- Alerts are checked while the site is open in a tab, not when it is closed.

Nothing here is financial advice.
