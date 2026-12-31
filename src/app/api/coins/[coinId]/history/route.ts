import { NextResponse } from "next/server";
import { ApiError, parseCoinId, route } from "@/lib/api";
import { getCoinHistory, isHistoryRange } from "@/lib/coingecko";

//prices over time, for the charts and the Strategy Lab
export const GET = route<{ coinId: string }>({}, async ({ req, params, limit }) => {
    //each coin and range can cost a CoinGecko request, so this has its own lower limit
    limit("history", 60);
    const range = req.nextUrl.searchParams.get("range") ?? "1d";
    if (!isHistoryRange(range)) throw new ApiError(400, "Invalid range");
    const points = await getCoinHistory(parseCoinId(params.coinId), range);
    if (!points) throw new ApiError(404, "Coin not found");
    return NextResponse.json({ points });
});
