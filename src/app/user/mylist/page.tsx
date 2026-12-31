import ListsView from "@/components/MyList/ListsView";
import PageShell from "@/components/PageShell";

export default function ListsPage() {
    return (
        <PageShell title="Your Lists">
            <ListsView />
        </PageShell>
    );
}
