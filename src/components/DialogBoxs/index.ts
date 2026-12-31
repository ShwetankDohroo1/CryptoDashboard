"use client";
//every dialog of the app. Their code is only loaded when one is opened, so import them from here
import { lazyDialog } from "@/components/ui/lazy-dialog";

export const ConfirmDialog = lazyDialog(() => import("@/components/ui/confirm-dialog"), ({ open }) => open);
export const CreateListDialog = lazyDialog(() => import("./CreateListBox"), ({ open }) => open);
export const AddToListDialog = lazyDialog(() => import("./addToListDialogBox"), ({ coin }) => !!coin);
export const AlertDialog = lazyDialog(() => import("./alertDialogBox"), ({ coin }) => !!coin);
export const TradeDialog = lazyDialog(() => import("./tradeCoinDialog"), ({ type }) => !!type);
