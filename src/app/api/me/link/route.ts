import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { createLinkCode } from "@/lib/session";

//a code that signs another device in as the same user
export const POST = route({}, ({ requireUser, limit }) => {
    limit("link", 10);
    return NextResponse.json(createLinkCode(requireUser().id));
});
