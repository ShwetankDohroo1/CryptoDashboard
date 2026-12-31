import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/api";
import { avatarUrl, deleteAvatarFile, detectImage, MAX_AVATAR_BYTES, saveAvatarFile } from "@/lib/avatar";
import { getDb } from "@/lib/db";

const tooLarge = () => new ApiError(413, "Choose a picture smaller than 2 MB");

export const POST = route({ perMinute: 60 }, async ({ req, requireUser, limit }) => {
    limit("avatar", 10);
    //checked before the body is read into memory, the form around the file adds a little
    const length = Number(req.headers.get("content-length"));
    if (!length) throw new ApiError(411, "Missing file size");
    if (length > MAX_AVATAR_BYTES + 10_000) throw tooLarge();

    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "No picture uploaded");
    if (file.size > MAX_AVATAR_BYTES) throw tooLarge();

    const bytes = new Uint8Array(await file.arrayBuffer());
    const extension = detectImage(bytes);
    if (!extension) throw new ApiError(415, "Use a PNG, JPEG or WebP picture");

    const user = requireUser();
    const name = saveAvatarFile(bytes, extension);
    getDb().prepare("UPDATE users SET avatar = ? WHERE id = ?").run(name, user.id);
    deleteAvatarFile(user.avatar);
    return NextResponse.json({ avatarUrl: avatarUrl(name) });
});
