import { NextResponse } from "next/server";
import { ApiError, parseCoinId, route } from "@/lib/api";
import { getCoin } from "@/lib/coingecko";
import { getDb, transaction } from "@/lib/db";

const MAX_COINS = 250;

type Params = { id: string; coinId: string };

export const PUT = route<Params>({}, async ({ params, user }) => {
    const coin = await getCoin(parseCoinId(params.coinId));
    if (!coin) throw new ApiError(404, "Coin not found");

    transaction((db) => {
        const list = user && db.prepare("SELECT coin_limit FROM lists WHERE id = ? AND user_id = ?").get(params.id, user.id);
        if (!list) throw new ApiError(404, "List not found");
        const { count } = db.prepare("SELECT COUNT(*) AS count FROM list_coins WHERE list_id = ?").get(params.id) as { count: number };
        const exists = db.prepare("SELECT 1 FROM list_coins WHERE list_id = ? AND coin_id = ?").get(params.id, coin.value.id);
        if (exists) throw new ApiError(409, "This coin is already in the list");
        if (count >= ((list.coin_limit as number | null) ?? MAX_COINS)) throw new ApiError(400, "This list is full");
        db.prepare("INSERT INTO list_coins (list_id, coin_id, added_at) VALUES (?, ?, ?)").run(params.id, coin.value.id, Date.now());
    });
    return NextResponse.json({ success: true });
});

export const DELETE = route<Params>({}, ({ params, user }) => {
    const result = user && getDb().prepare(
        "DELETE FROM list_coins WHERE coin_id = ? AND list_id = (SELECT id FROM lists WHERE id = ? AND user_id = ?)"
    ).run(params.coinId, params.id, user.id);
    if (!result?.changes) throw new ApiError(404, "This coin is not in the list");
    return NextResponse.json({ success: true });
});
