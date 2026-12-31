import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";

export type ConfirmProps = {
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    isPending: boolean;
    onClose: () => void;
    onConfirm: () => void;
};

//asks before something is removed for good
export default function ConfirmDialog({ open, title, description, confirmLabel, isPending, onClose, onConfirm }: ConfirmProps) {
    return (
        <Dialog open={open} onClose={onClose} title={title} description={description}>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="ghost" onClick={onClose}>Cancel</Button>
                <Button variant="destructive" disabled={isPending} onClick={onConfirm}>{isPending ? "One moment…" : confirmLabel}</Button>
            </div>
        </Dialog>
    );
}
