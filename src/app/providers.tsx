"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import AlertWatcher from "@/components/Alert/AlertWatcher";

//client-only providers, kept out of the root layout so that it can export metadata
export default function Providers({ children }: { children: React.ReactNode }) {
    //one retry is enough, the server already falls back to older prices by itself
    const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));

    return (
        <QueryClientProvider client={queryClient}>
            {children}
            <AlertWatcher />
            <Toaster toastOptions={{ style: { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)" } }} />
        </QueryClientProvider>
    );
}
