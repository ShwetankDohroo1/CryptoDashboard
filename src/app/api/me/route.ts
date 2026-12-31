import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, route } from "@/lib/api";
import { avatarUrl } from "@/lib/avatar";
import { getDb } from "@/lib/db";
import { deleteUser, User } from "@/lib/session";
import { Profile } from "@/types";

const toProfile = (user: User | null): Profile => ({
    username: user?.username ?? "",
    email: user?.email ?? "",
    avatarUrl: avatarUrl(user?.avatar ?? null),
    createdAt: user?.created_at ?? null,
});

const profileSchema = z.object({
    username: z.string("Invalid username").trim().max(40, "Use at most 40 characters for the username"),
    email: z.union([z.literal(""), z.email().max(200)], "Enter a valid email, or leave it empty"),
});

export const GET = route({}, ({ user }) => NextResponse.json({ profile: toProfile(user) }));

export const PUT = route({}, async ({ req, requireUser }) => {
    const { username, email } = await readJson(req, profileSchema);
    const user = requireUser();
    getDb().prepare("UPDATE users SET username = ?, email = ? WHERE id = ?").run(username, email, user.id);
    return NextResponse.json({ profile: toProfile({ ...user, username, email }) });
});

//removes the user and everything saved for them, on all their devices
export const DELETE = route({}, ({ user, setSession }) => {
    if (user) deleteUser(user);
    setSession(null);
    return NextResponse.json({ success: true });
});
