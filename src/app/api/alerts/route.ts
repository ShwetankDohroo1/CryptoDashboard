import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/api";
import { getCoin } from "@/lib/coingecko";
import { coinIdSchema } from "@/lib/coinId";
import { getDb } from "@/lib/db";

const MAX_ALERTS = 100;

const alertSchema = z.object({
    coinId: coinIdSchema,
    condition: z.enum(["<=", ">="], "Invalid condition"),
    value: z.number("Enter a target price").positive("The target price must be above 0").max(1e12, "The target price is too high"),
});

export const POST = route({}, async ({ req, requireUser }) => {
    const { coinId, condition, value } = await readJson(req, alertSchema);
    const coin = await getCoin(coinId);
    if (!coin) throw new ApiError(404, "Coin not found");

    const user = requireUser();
    const db = getDb();
    const { count } = db.prepare("SELECT COUNT(*) AS count FROM alerts WHERE user_id = ?").get(user.id) as { count: number };
    if (count >= MAX_ALERTS) throw new ApiError(400, `You can have at most ${MAX_ALERTS} alerts, remove one first`);
    const id = randomUUID();
    db.prepare("INSERT INTO alerts (id, user_id, coin_id, condition, value, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, user.id, coin.value.id, condition, value, Date.now());
    return NextResponse.json({ id }, { status: 201 });
});
