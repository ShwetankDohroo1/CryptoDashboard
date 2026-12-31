import { ComponentType, useEffect, useState } from "react";
import toast from "react-hot-toast";

const IDLE_MS = 2000;

//keeps the code of a dialog out of the page. It follows when the page has settled, or at once when the dialog is opened before that
export function lazyDialog<P extends object>(load: () => Promise<{ default: ComponentType<P> }>, isOpen: (props: P) => boolean) {
    return function LazyDialog(props: P) {
        const [Dialog, setDialog] = useState<ComponentType<P> | null>(null);
        const open = isOpen(props);

        useEffect(() => {
            if (Dialog) return;
            const start = () => load().then((loaded) => setDialog(() => loaded.default), () => {
                if (open) toast.error("Couldn't open this. Check your connection, then try again.");
            });
            const timer = setTimeout(start, open ? 0 : IDLE_MS);
            return () => clearTimeout(timer);
        }, [open, Dialog]);

        return Dialog && <Dialog {...props} />;
    };
}
