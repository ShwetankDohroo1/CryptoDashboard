//server only: profile pictures, stored next to the database. Files added to public/ after a build are never served
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/db";

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
type Extension = keyof typeof TYPES;

const FILE_NAME = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;

const folder = () => path.join(dataDir(), "avatars");

//looks at the content, because the name and type sent by the browser can be anything. SVG can hold scripts and is not allowed
export function detectImage(bytes: Uint8Array): Extension | null {
    const startsWith = (signature: number[], offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
    if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
    if (startsWith([0xff, 0xd8, 0xff])) return "jpg";
    if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
    return null;
}

export function saveAvatarFile(bytes: Uint8Array, extension: Extension): string {
    const name = `${randomUUID()}.${extension}`;
    mkdirSync(folder(), { recursive: true });
    writeFileSync(path.join(folder(), name), bytes);
    return name;
}

export function deleteAvatarFile(name: string | null) {
    if (name && FILE_NAME.test(name)) rmSync(path.join(folder(), name), { force: true });
}

export async function readAvatarFile(name: string): Promise<{ bytes: Uint8Array<ArrayBuffer>; type: string } | null> {
    const extension = FILE_NAME.exec(name)?.[1] as Extension | undefined;
    if (!extension) return null;
    try {
        return { bytes: new Uint8Array(await readFile(path.join(folder(), name))), type: TYPES[extension] };
    }
    catch {
        return null;
    }
}

export const avatarUrl = (name: string | null) => (name ? `/api/avatars/${name}` : null);
