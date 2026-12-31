"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDialog, CreateListDialog } from "@/components/DialogBoxs";
import ListCoins from "@/components/MyList/ListCoins";
import ListsSkeleton from "@/components/MyList/skeleton";
import { Button } from "@/components/ui/button";
import StateMessage from "@/components/ui/state-message";
import { useLast } from "@/hooks/useLast";
import { useDeleteList, useLists, useRemoveFromList } from "@/hooks/useLists";
import { errorMessage } from "@/lib/http";
import { CoinList } from "@/types";

const countText = ({ coinIds: { length }, limit }: CoinList) => `${limit ? `${length} of ${limit}` : length} ${length === 1 && !limit ? "coin" : "coins"}`;

//lists the user created, one of them is shown
export default function ListsView() {
    const { data: lists, isError, isFetching, refetch } = useLists();
    const [chosenId, setChosenId] = useState<string | null>(null);
    const [isCreating, setIsCreating] = useState(false);
    const [toDelete, setToDelete] = useState<CoinList | null>(null);
    const removeCoin = useRemoveFromList();
    const removeList = useDeleteList();
    const deleted = useLast(toDelete);
    const onError = (err: unknown) => toast.error(errorMessage(err));

    if (!lists && isError && !isFetching) {
        return <StateMessage title="Couldn't load your lists" description="Something went wrong while loading them. Try again." onRetry={refetch} />;
    }
    if (!lists) return <ListsSkeleton />;

    const list = lists.find(({ id }) => id === chosenId) ?? lists.at(0);
    return (
        <>
            {!list && <StateMessage title="No lists yet" description="Lists keep coins together that you want to watch. Create one, then add coins with their plus button." action={{ label: "Create a list", onClick: () => setIsCreating(true) }} />}
            {list && (
                <>
                    <ul className="mb-6 flex flex-wrap gap-2">
                        {lists.map((item) => (
                            <li key={item.id} className="max-w-full">
                                <Button variant={item === list ? "selected" : "secondary"} aria-pressed={item === list} className="max-w-full" onClick={() => setChosenId(item.id)}>
                                    <span className="truncate">{item.name}</span> <span className="font-normal tabular-nums opacity-75">{item.coinIds.length}</span>
                                </Button>
                            </li>
                        ))}
                        <li><Button variant="ghost" onClick={() => setIsCreating(true)}><Plus /> New list</Button></li>
                    </ul>
                    <section aria-label={list.name}>
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <p className="text-sm text-muted-foreground">{countText(list)}</p>
                            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setToDelete(list)}><Trash2 /> Delete list</Button>
                        </div>
                        <ListCoins list={list} onRemove={(coin) => removeCoin.mutate({ listId: list.id, coinId: coin.id }, { onSuccess: () => toast.success(`${coin.name} removed from ${list.name}`), onError })} />
                    </section>
                </>
            )}
            <CreateListDialog open={isCreating} onClose={() => setIsCreating(false)} onCreated={setChosenId} />
            <ConfirmDialog open={!!toDelete} title={`Delete ${deleted?.name}?`} description="The list and the coins saved in it will be removed. This can't be undone." confirmLabel="Delete list"
                isPending={removeList.isPending} onClose={() => setToDelete(null)}
                onConfirm={() => toDelete && removeList.mutate(toDelete.id, {
                    onSuccess: () => {
                        toast.success(`${toDelete.name} deleted`);
                        setToDelete(null);
                    },
                    onError,
                })} />
        </>
    );
}
