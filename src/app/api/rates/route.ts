import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getRates } from "@/lib/coingecko";

//how much of each currency one dollar is worth
export const GET = route({}, async () => NextResponse.json({ rates: await getRates() }));
