import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

//for uptime checks and the Docker health check. CoinGecko is left out: restarting the app wouldn't fix an outage there
export function GET() {
    const headers = { "Cache-Control": "no-store" };
    try {
        getDb().prepare("SELECT 1").get();
        return NextResponse.json({ status: "ok" }, { headers });
    }
    catch (err) {
        console.error("Health check failed:", err);
        return NextResponse.json({ status: "error" }, { status: 503, headers });
    }
}
