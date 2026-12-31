import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getGlobalStats } from "@/lib/coingecko";

//totals of the whole crypto market
export const GET = route({}, async () => NextResponse.json({ stats: await getGlobalStats() }));
