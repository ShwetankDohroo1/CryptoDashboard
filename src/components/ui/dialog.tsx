"use client";
import { useRef } from "react";
import * as Primitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
    open: boolean;
    onClose: () => void;
    title: React.ReactNode;
    description?: React.ReactNode;
    children: React.ReactNode;
};

//a window in the middle, or a sheet at the bottom of a phone
export default function Dialog({ open, onClose, title, description, children }: Props) {
    //Radix only knows the button that opened it when that is a Trigger, so keyboard users would start at the top again
    const opener = useRef<Element | null>(null);
    const handleCloseFocus = (event: Event) => {
        event.preventDefault();
        if (opener.current instanceof HTMLElement) opener.current.focus();
    };

    return (
        <Primitive.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <Primitive.Portal>
                <Primitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                <Primitive.Content {...(description ? {} : { "aria-describedby": undefined })}
                    onOpenAutoFocus={() => { opener.current = document.activeElement; }} onCloseAutoFocus={handleCloseFocus}
                    className={cn(
                        "fixed z-50 grid max-h-[90dvh] w-full gap-5 overflow-y-auto border bg-card p-6 shadow-2xl shadow-black/40 outline-none duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
                        "max-sm:inset-x-0 max-sm:bottom-0 max-sm:rounded-t-2xl max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] max-sm:data-[state=closed]:slide-out-to-bottom-1/2 max-sm:data-[state=open]:slide-in-from-bottom-1/2",
                        "sm:left-1/2 sm:top-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:data-[state=closed]:zoom-out-97 sm:data-[state=open]:zoom-in-97"
                    )}>
                    <div className="space-y-2 pr-10">
                        <Primitive.Title className="text-xl font-semibold leading-tight">{title}</Primitive.Title>
                        {description && <Primitive.Description className="text-sm text-muted-foreground">{description}</Primitive.Description>}
                    </div>
                    {children}
                    <Primitive.Close aria-label="Close" className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                        <X aria-hidden className="size-5" />
                    </Primitive.Close>
                </Primitive.Content>
            </Primitive.Portal>
        </Primitive.Root>
    );
}
