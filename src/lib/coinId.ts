import { z } from "zod";

//what CoinGecko ids look like, checked before one is stored or sent anywhere
export const coinIdSchema = z.string("Invalid coin").regex(/^[a-z0-9][a-z0-9._-]{0,99}$/i, "Invalid coin");
