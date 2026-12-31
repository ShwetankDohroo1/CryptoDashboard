import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/api";
import { getQuotesIfAvailable } from "@/lib/coingecko";
import { getDb } from "@/lib/db";
import { CoinList } from "@/types";

const MAX_LISTS = 50;

const listSchema = z.object({
    name: z.string("Enter a name").trim().min(1, "Enter a name").max(60, "Use at most 60 characters for the name"),
    limit: z.int("The maximum must be a whole number").min(1, "The maximum must be at least 1").max(250, "A list can hold at most 250 coins").nullish(),
});

//every list of the user with the coins in it
export const GET = route({}, async ({ user }) => {
    if (!user) return NextResponse.json({ lists: [] });
    const db = getDb();
    const lists = db.prepare("SELECT id, name, coin_limit FROM lists WHERE user_id = ? ORDER BY created_at").all(user.id) as { id: string; name: string; coin_limit: number | null }[];
    const rows = db.prepare(
        "SELECT list_id, coin_id FROM list_coins JOIN lists ON lists.id = list_coins.list_id WHERE lists.user_id = ? ORDER BY added_at"
    ).all(user.id) as { list_id: string; coin_id: string }[];
    const quotes = await getQuotesIfAvailable(rows.map((row) => row.coin_id));

    return NextResponse.json({
        lists: lists.map(({ id, name, coin_limit }): CoinList => {
            const coinIds = rows.filter((row) => row.list_id === id).map((row) => row.coin_id);
            return { id, name, limit: coin_limit, coinIds, coins: coinIds.flatMap((coinId) => quotes.get(coinId)?.coin ?? []) };
        }),
    });
});

export const POST = route({}, async ({ req, requireUser }) => {
    const { name, limit } = await readJson(req, listSchema);
    const user = requireUser();
    const db = getDb();
    const { count } = db.prepare("SELECT COUNT(*) AS count FROM lists WHERE user_id = ?").get(user.id) as { count: number };
    if (count >= MAX_LISTS) throw new ApiError(400, `You can have at most ${MAX_LISTS} lists`);
    const id = randomUUID();
    db.prepare("INSERT INTO lists (id, user_id, name, coin_limit, created_at) VALUES (?, ?, ?, ?, ?)").run(id, user.id, name, limit ?? null, Date.now());
    return NextResponse.json({ list: { id, name, limit: limit ?? null, coinIds: [], coins: [] } satisfies CoinList }, { status: 201 });
});
