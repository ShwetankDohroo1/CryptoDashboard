import { route } from "@/lib/api";
import { getDb } from "@/lib/db";

//everything stored about the user, as one file
export const GET = route({}, ({ user }) => {
    const db = getDb();
    const all = (sql: string) => (user ? db.prepare(sql).all(user.id) : []);
    const data = {
        exportedAt: new Date().toISOString(),
        profile: user && { username: user.username, email: user.email, createdAt: user.created_at },
        cash: user?.cash ?? null,
        holdings: all("SELECT coin_id, quantity, cost FROM holdings WHERE user_id = ?"),
        trades: all("SELECT coin_id, type, quantity, price, total, profit, created_at FROM trades WHERE user_id = ? ORDER BY created_at"),
        alerts: all("SELECT coin_id, condition, value, is_active, created_at, triggered_at FROM alerts WHERE user_id = ?"),
        favorites: all("SELECT coin_id FROM favorites WHERE user_id = ?"),
        lists: all("SELECT lists.name, list_coins.coin_id FROM lists LEFT JOIN list_coins ON list_coins.list_id = lists.id WHERE lists.user_id = ?"),
    };
    return new Response(JSON.stringify(data, null, 2), {
        headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="cryptodash-data.json"' },
    });
});
