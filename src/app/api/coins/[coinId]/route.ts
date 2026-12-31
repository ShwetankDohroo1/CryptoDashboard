import { NextResponse } from "next/server";
import { ApiError, parseCoinId, route } from "@/lib/api";
import { getCoin } from "@/lib/coingecko";
import { CoinResponse } from "@/types";

export const GET = route<{ coinId: string }>({}, async ({ params }) => {
    const coin = await getCoin(parseCoinId(params.coinId));
    if (!coin) throw new ApiError(404, "Coin not found");
    return NextResponse.json({ coin: coin.value, updatedAt: coin.fetchedAt } satisfies CoinResponse);
});
