import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { transaction } from "@/lib/db";
import { STARTING_CASH } from "@/lib/portfolio";

//back to the starting cash with no coins and no trades
export const POST = route({}, ({ user }) => {
    if (user) {
        transaction((db) => {
            db.prepare("DELETE FROM holdings WHERE user_id = ?").run(user.id);
            db.prepare("DELETE FROM trades WHERE user_id = ?").run(user.id);
            db.prepare("UPDATE users SET cash = ?, portfolio_since = ? WHERE id = ?").run(STARTING_CASH, Date.now(), user.id);
        });
    }
    return NextResponse.json({ success: true });
});
