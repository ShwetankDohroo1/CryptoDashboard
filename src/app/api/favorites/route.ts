import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { loadFavorites } from "@/lib/loadFavorites";

export const GET = route({}, ({ user }) => NextResponse.json({ coinIds: loadFavorites(user) }));
