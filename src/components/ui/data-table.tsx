import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type Column<Row, Key extends string = string> = {
    id: string;
    header: React.ReactNode;
    //alignment, and on which screens the column is shown
    className?: string;
    //what a click on the header sorts by
    sortKey?: Key;
    cell: (row: Row, index: number) => React.ReactNode;
};

type Props<Row, Key extends string> = {
    columns: Column<Row, Key>[];
    rows: Row[];
    getKey: (row: Row) => string;
    //without these the headers are plain text
    sort?: { key: Key; isDescending: boolean };
    onSort?: (key: Key) => void;
    //a click anywhere in a row follows its first link
    isRowLink?: boolean;
};

const followLink = (event: React.MouseEvent<HTMLTableRowElement>) => {
    if ((event.target as Element).closest("a, button") || window.getSelection()?.toString()) return;
    event.currentTarget.querySelector("a")?.click();
};

//every table of the app. From large screens on nothing has to scroll sideways, so there the header can stay in view
export default function DataTable<Row, Key extends string = string>({ columns, rows, getKey, sort, onSort, isRowLink }: Props<Row, Key>) {
    return (
        <div className="relative panel max-lg:overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
                <thead>
                    <tr className="h-12">
                        {columns.map(({ id, header, className, sortKey }) => {
                            const isSorted = !!sortKey && sort?.key === sortKey;
                            const Arrow = sort?.isDescending ? ArrowDown : ArrowUp;
                            return (
                                <th key={id} scope="col" aria-sort={isSorted ? (sort?.isDescending ? "descending" : "ascending") : undefined}
                                    className={cn("whitespace-nowrap bg-card px-2.5 text-left font-medium text-muted-foreground relative after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border first:rounded-tl-2xl first:pl-5 last:rounded-tr-2xl last:pr-5 sm:px-4 lg:sticky lg:top-16 lg:z-10", className)}>
                                    {sortKey && onSort ? (
                                        <button type="button" onClick={() => onSort(sortKey)} className={cn("inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", isSorted && "text-foreground")}>
                                            {header}
                                            {isSorted && <Arrow aria-hidden className="size-3.5" />}
                                        </button>
                                    ) : header}
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => (
                        <tr key={getKey(row)} onClick={isRowLink ? followLink : undefined} className={cn("h-16 border-b transition-colors last:border-b-0 hover:bg-secondary/40", isRowLink && "cursor-pointer")}>
                            {columns.map(({ id, className, cell }) => <td key={id} className={cn("whitespace-nowrap px-2.5 first:pl-5 last:pr-5 sm:px-4", className)}>{cell(row, index)}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
