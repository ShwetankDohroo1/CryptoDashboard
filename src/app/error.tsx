"use client";
import PageShell from "@/components/PageShell";
import StateMessage from "@/components/ui/state-message";

//shown when rendering a page fails. Next already logs the error on the server
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
    return (
        <PageShell>
            <StateMessage title="This page didn't load" description="Something went wrong on our side. Try again in a moment." onRetry={retry} />
        </PageShell>
    );
}
