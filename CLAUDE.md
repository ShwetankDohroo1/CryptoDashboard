# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Crypto trading simulator that judges decisions: ghost portfolios replay the user's trades, and the Strategy Lab backtests strategies with a luck test. Next.js 16 App Router, React 19, Tailwind 4, Radix dialogs, TanStack Query, SQLite through `node:sqlite`. `README.md` describes features and architecture for humans; keep it in step when those change.

## Commands

```bash
npm ci                 # Node 24 or later
npm run dev            # http://localhost:3000
npm run check          # lint, route types + tsc, vitest
npx vitest run tests/api.test.ts -t "restarts"   # one group of tests
npm run build
```

To try things without touching `data/`, start with `DATA_DIR=/some/temp/folder`. Files added to `public/` after a build aren't served. Next's own docs for the installed version are in `node_modules/next/dist/docs/app/`.

## Architecture

**Route handlers.** Every handler is wrapped in `route()` from `src/lib/api.ts`, which does rate limiting, the origin check for writes, the session and error responses. Handlers get `{ req, params, user, requireUser, setSession, limit }`. Use `requireUser()` only when something is saved, because it creates the user: reading must work for visitors without one. Throw `ApiError` for messages meant for the visitor; everything else becomes a generic 500. Validate bodies with `readJson(req, schema)` and coin IDs with `coinIdSchema`. Every query on user data must filter by `user.id`.

**Engine.** `portfolio.ts` (trades, average cost, ghosts, value history) and `backtest.ts` (strategies, drawdown, luck test) are pure and shared by server and browser. Keep I/O out of them. Backtest strategies receive prices up to yesterday only; never pass them today's price.

**Prices.** All CoinGecko access goes through `coingecko.ts` (server only): in-memory cache, shared requests, a pause after 429, stale fallback, and a copy in the `coin_cache` table (`coinStore.ts`; raise `VERSION` there when the cached shape changes). Values come with `fetchedAt`; pass it on so the UI can say how old they are. A refresh keeps a caller waiting 200 ms at most when there is an older value within `acceptAge`: 10 minutes by default, `Infinity` for pages (the browser refreshes old prices right away), 0 for trades. Trades refuse quotes older than 10 minutes. The 7-day history comes from the hourly prices of the market request and costs no request. Coin IDs are CoinGecko IDs (XRP is `ripple`).

**Rendering.** The home, coin and portfolio pages are rendered per request (from the cache) and seed the hooks with `initial`; `loadMyPortfolio()` and `loadMyFavorites()` add what belongs to the session cookie. Wrap everything a page can do without in `ifQuick()`, so that it never waits long: the browser then shows a skeleton and asks for it. Don't make them static: `coingecko.ts` fetches with `no-store`, which fails during prerendering, and the pages would silently ship without prices. The other personal pages are static shells that load in the browser. The coin page has no `loading.tsx` on purpose: streaming would turn its 404 into a 200.

**Database.** `getDb()` returns one shared synchronous connection. Schema changes are new entries at the end of `MIGRATIONS` in `db.ts`; never edit an old entry. Wrap several writes in `transaction()`. The app must run as a single process.

**Client.** Hooks in `src/hooks` own the queries and mutations, `src/lib/http.ts` the requests. `AlertWatcher` in `providers.tsx` checks alerts on every page. Prices are stored in USD, `useCurrency()` converts and formats. Server-rendered text can't know the currency or timezone of the visitor: use `src/lib/formatUsd.ts`, `LocalTime` for dates, and `useIsBrowser()` for the rest.

**SEO.** Pages set their own metadata, client pages through a sibling `layout.tsx`. `/user/*` and `/alerts` are `noindex`. An unknown coin is a real 404. A child's `openGraph` replaces the parent's, so repeat `images`. New public pages belong in `sitemap.ts`.

**UI.** Dark only, tokens are in the `.dark` block of `globals.css`. One typeface (Geist), nearly black background, hairline borders, and the accent only for the main action, the current choice and the visitor. Facts about the market sit on a `panel`; whatever judges the visitor (ghosts, skill or luck, own position) sits on a `field`, the same panel in the light of the accent. In charts the visitor is a solid line in the accent, ghosts are pale and dashed, and a price is green or red by its change in the range. `display` is for page titles and the one number that matters most. The header is sticky, so other sticky things start below it. No large areas in the accent, glows, cards inside cards, or small capital labels above headings.

**Components.** Use what is in `src/components/ui` before adding a library: `LineChart` (SVG, rendered on the server, works by mouse, touch and keyboard), `DataTable`, `Segmented`, `StatStrip`, `StateMessage`, `CoinLink`. Dialogs are imported from `DialogBoxs/index.ts`, which loads them lazily; they are bottom sheets on phones. Phones have a tab bar at the bottom, so check pages at 375 px. `--chart-1` to `--chart-4` were checked for color blindness together, and each strategy keeps its color. Every async view uses `StateMessage` for empty and error states, and has a skeleton built from `Skeleton`, `TextSkeleton`, `ChartSkeleton` and `TableSkeleton` with the sizes of the real thing: change both together, nothing may move when the data arrives. Show what needs no data at once instead of a skeleton. Links to pages rendered per request contain `NavProgress`. `marketColumns` is shared by the market table and the lists.

## Gotchas

- `error.tsx` receives `retry`, not `reset`, since Next 16.
- `params` is a Promise.
- `text-wrap: pretty` also resets `white-space: nowrap` in children; use `text-wrap-style`.
- `next/font/google` downloads the font during the build, so a build needs a network connection.
- `loading.tsx` renders its skeleton on the server, so skeletons can't import from files that use hooks. That is why the layout of `GhostPanel` is in `ghosts.ts`.
- `data/userdb.db` belongs to the version before 1.0 and is no longer used.
- The CSP only allows this site: images from elsewhere must go through `next/image` (`remotePatterns` in `next.config.ts`).
