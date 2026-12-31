import { useSyncExternalStore } from "react";

const noSubscription = () => () => { };

//false on the server and while its HTML is taken over, for what only the browser knows: language, timezone, permissions
export const useIsBrowser = () => useSyncExternalStore(noSubscription, () => true, () => false);
