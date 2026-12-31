import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/api";
import { getQuotes } from "@/lib/coingecko";
import { coinIdSchema } from "@/lib/coinId";
import { transaction } from "@/lib/db";
import { applyTrade, Position, roundQuantity, TradeError } from "@/lib/portfolio";

//a trade is refused when the price moved more than this since the visitor last saw it
const MAX_PRICE_MOVE = 0.01;
const MAX_QUOTE_AGE = 10 * 60 * 1000;
const MAX_TRADES = 5000;

const tradeSchema = z.object({
    type: z.enum(["buy", "sell"], "Invalid trade"),
    coinId: coinIdSchema,
    quantity: z.number("Enter a quantity").min(0.00000001, "Enter a quantity above 0").max(1e15, "The quantity is too large"),
    //only compared with the real price, a trade never uses it
    expectedPrice: z.number("Missing price").positive("Missing price"),
});

export const POST = route({ perMinute: 30 }, async ({ req, requireUser }) => {
    const order = await readJson(req, tradeSchema);
    const quotes = await getQuotes([order.coinId, "bitcoin"], { acceptAge: 0 });
    const quote = quotes.get(order.coinId);
    if (!quote) throw new ApiError(404, "Coin not found");

    const price = quote.coin.priceUsd;
    if (!price || Date.now() - quote.fetchedAt > MAX_QUOTE_AGE) throw new ApiError(503, "There is no current price for this coin. Try again in a few minutes.");
    if (Math.abs(price - order.expectedPrice) / price > MAX_PRICE_MOVE) throw new ApiError(409, "The price has changed. Check the new price, then try again.");

    const user = requireUser();
    const quantity = roundQuantity(order.quantity);
    try {
        const total = transaction((db) => {
            //read again inside the transaction, another request may have traded in the meantime
            const { cash } = db.prepare("SELECT cash FROM users WHERE id = ?").get(user.id) as { cash: number };
            const { count } = db.prepare("SELECT COUNT(*) AS count FROM trades WHERE user_id = ?").get(user.id) as { count: number };
            if (count >= MAX_TRADES) throw new TradeError("You've reached the maximum number of trades. Reset your portfolio to start again.");
            const position = db.prepare("SELECT quantity, cost FROM holdings WHERE user_id = ? AND coin_id = ?").get(user.id, order.coinId) as Position | undefined;

            const result = applyTrade(cash, position ?? null, { type: order.type, quantity, price });
            db.prepare("UPDATE users SET cash = ? WHERE id = ?").run(result.cash, user.id);
            if (result.position) {
                db.prepare(
                    `INSERT INTO holdings (user_id, coin_id, quantity, cost) VALUES (?, ?, ?, ?)
                     ON CONFLICT (user_id, coin_id) DO UPDATE SET quantity = excluded.quantity, cost = excluded.cost`
                ).run(user.id, order.coinId, result.position.quantity, result.position.cost);
            }
            else {
                db.prepare("DELETE FROM holdings WHERE user_id = ? AND coin_id = ?").run(user.id, order.coinId);
            }
            db.prepare(
                "INSERT INTO trades (id, user_id, coin_id, type, quantity, price, total, profit, btc_price, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            ).run(randomUUID(), user.id, order.coinId, order.type, quantity, price, result.total, result.profit, quotes.get("bitcoin")?.coin.priceUsd || null, Date.now());
            return result.total;
        });
        return NextResponse.json({ quantity, price, total }, { status: 201 });
    }
    catch (err) {
        if (err instanceof TradeError) throw new ApiError(400, err.message);
        throw err;
    }
});
