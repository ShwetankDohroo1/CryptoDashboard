"use client";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import toast from "react-hot-toast";
import CreateListDialog from "@/components/DialogBoxs/CreateListBox";
import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import { useLast } from "@/hooks/useLast";
import { useAddToList, useLists } from "@/hooks/useLists";
import { errorMessage } from "@/lib/http";
import { Coin, CoinList } from "@/types";

//open while there is a coin
type Props = { coin: Coin | null; onClose: () => void };

const AddToListDialog = ({ coin: openCoin, onClose }: Props) => {
    const coin = useLast(openCoin);
    const [isCreating, setIsCreating] = useState(false);
    const { data: lists } = useLists();
    const { mutate, isPending } = useAddToList();

    const handleAdd = (list: CoinList) => {
        if (!coin) return;
        mutate({ listId: list.id, coinId: coin.id }, {
            onSuccess: () => {
                toast.success(`${coin.name} added to ${list.name}`);
                onClose();
            },
            onError: (err) => toast.error(errorMessage(err)),
        });
    };

    const description = !lists ? "Loading your lists…" : lists.length ? "Choose one of your lists." : "You don't have any lists yet.";

    return (
        <>
            <Dialog open={!!openCoin} onClose={onClose} title={`Add ${coin?.name ?? "coin"} to a list`} description={description}>
                {!!lists?.length && (
                    <ul className="max-h-72 space-y-2 overflow-y-auto">
                        {lists.map((list) => {
                            const count = list.coinIds.length;
                            const isFull = list.limit !== null && count >= list.limit;
                            const isAdded = !!coin && list.coinIds.includes(coin.id);
                            return (
                                <li key={list.id}>
                                    <Button variant="secondary" className="h-12 w-full justify-between rounded-lg" disabled={isFull || isAdded || isPending} onClick={() => handleAdd(list)}>
                                        <span className="truncate">{list.name}</span>
                                        <span className="flex items-center gap-1 font-normal tabular-nums text-muted-foreground">
                                            {isAdded ? <><Check /> Added</> : isFull ? "Full" : list.limit ? `${count} of ${list.limit}` : count}
                                        </span>
                                    </Button>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <Button variant={lists?.length ? "ghost" : "default"} onClick={() => setIsCreating(true)}><Plus /> Create a list</Button>
            </Dialog>
            <CreateListDialog open={isCreating} onClose={() => setIsCreating(false)} />
        </>
    );
};
export default AddToListDialog;
