import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getTopCoins } from "@/lib/coingecko";
import { CoinsResponse } from "@/types";

//the 100 largest coins
export const GET = route({}, async () => {
    const { value, fetchedAt } = await getTopCoins();
    return NextResponse.json({ coins: value, updatedAt: fetchedAt } satisfies CoinsResponse);
});
