import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { getDb } from "@/lib/db";

//deletes a list of the user with everything in it
export const DELETE = route<{ id: string }>({}, ({ params, user }) => {
    const result = user && getDb().prepare("DELETE FROM lists WHERE id = ? AND user_id = ?").run(params.id, user.id);
    if (!result?.changes) throw new ApiError(404, "List not found");
    return NextResponse.json({ success: true });
});
