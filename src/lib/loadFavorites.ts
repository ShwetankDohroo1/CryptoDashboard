//server only: the coins a visitor marked with a star, for the route handler and for the page that already contains them
import { getDb } from "@/lib/db";
import { ifQuick } from "@/lib/ifQuick";
import { currentUser, User } from "@/lib/session";

export const loadFavorites = (user: User | null) =>
    user ? getDb().prepare("SELECT coin_id FROM favorites WHERE user_id = ?").all(user.id).map((row) => row.coin_id as string) : [];

//undefined when that fails, then the browser asks for them
export const loadMyFavorites = () => ifQuick(currentUser().then(loadFavorites));
