import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { loadPortfolio } from "@/lib/loadPortfolio";

export const GET = route({}, async ({ user }) => NextResponse.json((await loadPortfolio(user)).portfolio));
