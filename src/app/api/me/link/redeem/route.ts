import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/api";
import { redeemLinkCode, removeSession, SESSION_COOKIE } from "@/lib/session";

const schema = z.object({ code: z.string("Enter the code").trim().min(1, "Enter the code").max(40, "This code is wrong or has expired") });

export const POST = route({}, async ({ req, setSession, limit }) => {
    //few enough that codes can't be guessed while they are valid
    limit("redeem", 5);
    const { code } = await readJson(req, schema);
    const token = redeemLinkCode(code);
    if (!token) throw new ApiError(400, "This code is wrong or has expired");
    removeSession(req.cookies.get(SESSION_COOKIE)?.value);
    setSession(token);
    return NextResponse.json({ success: true });
});
