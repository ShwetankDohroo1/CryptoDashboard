import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { getDb } from "@/lib/db";

//turns an alert that already fired back on
export const PUT = route<{ id: string }>({}, ({ params, user }) => {
    const result = user && getDb().prepare("UPDATE alerts SET is_active = 1, triggered_at = NULL WHERE id = ? AND user_id = ?").run(params.id, user.id);
    if (!result?.changes) throw new ApiError(404, "Alert not found");
    return NextResponse.json({ success: true });
});

export const DELETE = route<{ id: string }>({}, ({ params, user }) => {
    const result = user && getDb().prepare("DELETE FROM alerts WHERE id = ? AND user_id = ?").run(params.id, user.id);
    if (!result?.changes) throw new ApiError(404, "Alert not found");
    return NextResponse.json({ success: true });
});
