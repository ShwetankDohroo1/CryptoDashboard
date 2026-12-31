import { NextResponse } from "next/server";
import { ApiError, parseCoinId, route } from "@/lib/api";
import { getDb } from "@/lib/db";

const MAX_FAVORITES = 250;

export const PUT = route<{ coinId: string }>({}, ({ params, requireUser }) => {
    const coinId = parseCoinId(params.coinId);
    const user = requireUser();
    const { count } = getDb().prepare("SELECT COUNT(*) AS count FROM favorites WHERE user_id = ?").get(user.id) as { count: number };
    if (count >= MAX_FAVORITES) throw new ApiError(400, `You can have at most ${MAX_FAVORITES} favorites`);
    getDb().prepare("INSERT OR IGNORE INTO favorites (user_id, coin_id) VALUES (?, ?)").run(user.id, coinId);
    return NextResponse.json({ success: true });
});

export const DELETE = route<{ coinId: string }>({}, ({ params, user }) => {
    if (user) getDb().prepare("DELETE FROM favorites WHERE user_id = ? AND coin_id = ?").run(user.id, params.coinId);
    return NextResponse.json({ success: true });
});
