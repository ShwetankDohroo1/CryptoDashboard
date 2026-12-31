import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getQuotesIfAvailable } from "@/lib/coingecko";
import { getDb } from "@/lib/db";
import { AlertCondition, AlertsResponse, PriceAlert } from "@/types";

type Row = { id: string; coin_id: string; condition: AlertCondition; value: number; is_active: number; created_at: number; triggered_at: number | null };

//lists the user's alerts and turns off the ones that are met. Done here and not in the browser, so that an alert
//fires once even when the site is open in several tabs or on several devices
export const POST = route({}, async ({ user }) => {
    if (!user) return NextResponse.json({ alerts: [], triggered: [] } satisfies AlertsResponse);

    const db = getDb();
    const rows = db.prepare("SELECT * FROM alerts WHERE user_id = ? ORDER BY is_active DESC, created_at DESC").all(user.id) as Row[];
    const quotes = await getQuotesIfAvailable(rows.map((row) => row.coin_id));
    const turnOff = db.prepare("UPDATE alerts SET is_active = 0, triggered_at = ? WHERE id = ? AND is_active = 1");

    const triggered: PriceAlert[] = [];
    const alerts = rows.map((row): PriceAlert => {
        const coin = quotes.get(row.coin_id)?.coin ?? null;
        const alert: PriceAlert = {
            id: row.id, coinId: row.coin_id, condition: row.condition, value: row.value,
            isActive: !!row.is_active, createdAt: row.created_at, triggeredAt: row.triggered_at, coin,
        };
        //a price of 0 means that CoinGecko has none right now
        const isMet = !!coin?.priceUsd && (row.condition === ">=" ? coin.priceUsd >= row.value : coin.priceUsd <= row.value);
        if (alert.isActive && isMet) {
            const now = Date.now();
            alert.isActive = false;
            alert.triggeredAt = now;
            //no change means that another request was faster and already told the user
            if (turnOff.run(now, row.id).changes) triggered.push(alert);
        }
        return alert;
    });
    return NextResponse.json({ alerts, triggered } satisfies AlertsResponse);
});
