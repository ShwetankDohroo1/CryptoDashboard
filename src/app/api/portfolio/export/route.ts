import { route } from "@/lib/api";
import { getDb } from "@/lib/db";

const COLUMNS = ["date", "type", "coin", "quantity", "price_usd", "total_usd", "realized_profit_usd"];

//every trade as a CSV file. All values are numbers, dates or coin ids, so nothing needs quoting
export const GET = route({}, ({ user }) => {
    const rows = user
        ? getDb().prepare("SELECT created_at, type, coin_id, quantity, price, total, profit FROM trades WHERE user_id = ? ORDER BY created_at").all(user.id)
        : [];
    const lines = rows.map((row) => [new Date(row.created_at as number).toISOString(), row.type, row.coin_id, row.quantity, row.price, row.total, row.profit ?? ""].join(","));
    return new Response([COLUMNS.join(","), ...lines].join("\r\n") + "\r\n", {
        headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cryptodash-trades.csv"' },
    });
});
