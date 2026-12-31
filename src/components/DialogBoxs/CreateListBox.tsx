"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateList } from "@/hooks/useLists";
import { errorMessage } from "@/lib/http";

type Props = { open: boolean; onClose: () => void; onCreated?: (listId: string) => void };

const CreateListDialog = ({ open, onClose, onCreated }: Props) => {
    const [name, setName] = useState("");
    const [limit, setLimit] = useState("");
    const { mutate, isPending } = useCreateList();

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        //the dialog above is part of the same React tree, its form must not be submitted too
        event.stopPropagation();
        mutate({ name, limit: limit ? Number(limit) : null }, {
            onSuccess: ({ list }) => {
                toast.success("List created");
                onCreated?.(list.id);
                onClose();
                setName("");
                setLimit("");
            },
            onError: (err) => toast.error(errorMessage(err)),
        });
    };

    return (
        <Dialog open={open} onClose={onClose} title="Create a list">
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                    <Label htmlFor="list-name">Name</Label>
                    <Input id="list-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="list-limit">Maximum coins (optional)</Label>
                    <Input id="list-limit" type="number" min={1} max={250} step={1} value={limit} onChange={(e) => setLimit(e.target.value)} />
                </div>
                <Button type="submit" size="lg" className="w-full" disabled={!name.trim() || isPending}>{isPending ? "Creating…" : "Create list"}</Button>
            </form>
        </Dialog>
    );
};
export default CreateListDialog;
