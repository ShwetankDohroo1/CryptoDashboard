import { useEffect, useRef, useState } from "react";
import { LayoutGrid, List, Search, Star } from "lucide-react";
import { AddToListDialog, AlertDialog } from "@/components/DialogBoxs";
import CryptoGrid from "@/components/GridView/gridViewBody";
import GridSkeleton from "@/components/GridView/grid-skeleton";
import { actionColumns } from "@/components/ListView/ListColumn";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import Segmented from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import StateMessage from "@/components/ui/state-message";
import TableSkeleton from "@/components/ui/table-skeleton";
import { useFavorites } from "@/hooks/useFavorites";
import { useCurrency } from "@/lib/currency";
import { nextSort, Sort, SortKey } from "@/lib/sortCoins";
import { Coin } from "@/types";

type View = "list" | "grid";

type Props = {
    view: View;
    onViewChange: (view: View) => void;
    data: Coin[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    showMore: () => void;
    canShowMore: boolean;
    query: string;
    onQueryChange: (query: string) => void;
    sort: Sort;
    onSortChange: (sort: Sort) => void;
    onlyFavorites: boolean;
    onOnlyFavoritesChange: (onlyFavorites: boolean) => void;
};

const views = [
    { value: "list", label: "List view", Icon: List },
    { value: "grid", label: "Grid view", Icon: LayoutGrid },
] as const;

const toValue = ({ key, isDescending }: Sort) => `${key}:${isDescending ? "desc" : "asc"}`;
const fromValue = (value: string): Sort => {
    const [key, direction] = value.split(":");
    return { key: key as SortKey, isDescending: direction === "desc" };
};

const sortOptions = [
    { value: "rank:asc", label: "Largest first" },
    { value: "change24h:desc", label: "Best today" },
    { value: "change24h:asc", label: "Worst today" },
    { value: "change7d:desc", label: "Best this week" },
    { value: "change7d:asc", label: "Worst this week" },
    { value: "volume24h:desc", label: "Most traded" },
];

//typing / anywhere on the page goes to the search field, like on many other sites
const useSearchKey = () => {
    const ref = useRef<HTMLInputElement>(null);
    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement;
            if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || target.isContentEditable || target.closest("input, textarea, select, [role=dialog]")) return;
            event.preventDefault();
            ref.current?.focus();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, []);
    return ref;
};

//all coins as a list or a grid, with search, sorting and the favorites filter above
const CryptoDisplay = (props: Props) => {
    const { view, onViewChange, data, isLoading, isError, onRetry, showMore, canShowMore, query, onQueryChange, sort, onSortChange, onlyFavorites, onOnlyFavoritesChange } = props;
    const [listCoin, setListCoin] = useState<Coin | null>(null);
    const [alertCoin, setAlertCoin] = useState<Coin | null>(null);
    const { favorites, toggleFavorite } = useFavorites();
    const { formatCompact } = useCurrency();
    const searchRef = useSearchKey();
    const sortValue = toValue(sort);

    const renderCoins = () => {
        if (isLoading) {
            return view === "list" ? <TableSkeleton label="Loading coins" rows={10} columns={6} hasChart /> : <GridSkeleton />;
        }
        if (isError) {
            return <StateMessage title="Couldn't load coins" description="The price service may be busy. Wait a minute, then try again." onRetry={onRetry} />;
        }
        if (data.length === 0) {
            return onlyFavorites && !query
                ? <StateMessage title="No favorites yet" description="Use the star next to any coin to keep it here." />
                : <StateMessage title="No coins found" description={`Nothing matches "${query}". Try a coin name or symbol, like Bitcoin or ETH.`} />;
        }
        return view === "list" ? (
            <DataTable columns={actionColumns({ formatCompact, favorites, toggleFavorite, addToList: setListCoin, addAlert: setAlertCoin })} rows={data} getKey={({ id }) => id}
                sort={sort} onSort={(key) => onSortChange(nextSort(sort, key))} isRowLink />
        ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.map((coin) => <CryptoGrid key={coin.id} coin={coin} />)}
            </div>
        );
    };

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="relative w-full sm:w-72">
                    <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input ref={searchRef} type="search" aria-label="Search coins" aria-keyshortcuts="/" value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder="Search name or symbol" className="pl-10" />
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:justify-end">
                    <Button variant={onlyFavorites ? "secondary" : "ghost"} className="max-sm:size-11 max-sm:px-0 max-sm:has-[>svg]:px-0" aria-pressed={onlyFavorites} onClick={() => onOnlyFavoritesChange(!onlyFavorites)}>
                        <Star className={onlyFavorites ? "fill-primary text-primary" : ""} /> <span className="max-sm:sr-only">Favorites</span>
                    </Button>
                    <Select aria-label="Sort coins" value={sortValue} onChange={(e) => onSortChange(fromValue(e.target.value))} className="min-w-0 max-sm:flex-1 sm:w-44">
                        {sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                        {/* chosen with a column header */}
                        {!sortOptions.some(({ value }) => value === sortValue) && <option value={sortValue}>By column</option>}
                    </Select>
                    <Segmented label="View" options={views} value={view} onChange={onViewChange} />
                </div>
            </div>

            {renderCoins()}

            {canShowMore && (
                <div className="mt-6 flex justify-center">
                    <Button variant="secondary" onClick={showMore}>Show more</Button>
                </div>
            )}
            <AddToListDialog coin={listCoin} onClose={() => setListCoin(null)} />
            <AlertDialog coin={alertCoin} onClose={() => setAlertCoin(null)} />
        </>
    );
};
export default CryptoDisplay;
