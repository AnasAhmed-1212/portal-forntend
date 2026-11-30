import { useId, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const alignment = (column) => column.right ? "text-right" : column.center ? "text-center" : "text-left";

export default function DataTable({ columns, data, pagination, progressPending, noDataComponent }) {
  const pageSizeId = useId();
  const [sort, setSort] = useState(null);
  const [pageSize, setPageSize] = useState(10);
  const [pageNumber, setPageNumber] = useState(1);
  const sorted = useMemo(() => {
    if (!sort || !columns[sort.index]?.selector) return data;
    const field = columns[sort.index].selector;
    return [...data].sort((a, b) =>
      collator.compare(String(field(a) ?? ""), String(field(b) ?? "")) * (sort.descending ? -1 : 1)
    );
  }, [columns, data, sort]);
  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const page = Math.min(pageNumber, totalPages);
  const start = pagination ? (page - 1) * pageSize : 0;
  const rows = pagination ? sorted.slice(start, start + pageSize) : sorted;

  return (
    <div className="w-full min-w-0" aria-busy={Boolean(progressPending)}>
      <Table className="min-w-full">
        <TableHeader className="bg-muted/55">
          <TableRow className="hover:bg-transparent">
            {columns.map((column, index) => {
              const active = sort?.index === index;
              const Icon = active ? (sort.descending ? ArrowDown : ArrowUp) : ArrowUpDown;
              return (
                <TableHead key={index} scope="col" className={cn("h-11 px-3 text-xs font-semibold text-muted-foreground", alignment(column),
                  column.pin === "right" && "sticky right-0 z-10 bg-muted")}
                  style={{ width: column.width, minWidth: column.minWidth ?? column.width }}
                  aria-sort={column.sortable ? (active ? (sort.descending ? "descending" : "ascending") : "none") : undefined}>
                  {column.sortable && column.selector ? (
                    <Button variant="ghost" size="sm" type="button" className="-mx-2 text-muted-foreground"
                      onClick={() => { setSort({ index, descending: active && !sort.descending }); setPageNumber(1); }}>
                      {column.name}<Icon aria-hidden className="size-3" />
                    </Button>
                  ) : column.name}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {progressPending ? Array.from({ length: 5 }, (_, index) => (
            <TableRow key={index}>{columns.map((_, cell) => <TableCell className="h-13 px-4" key={cell}><Skeleton className="h-4 w-20 max-w-full" /></TableCell>)}</TableRow>
          )) : rows.length ? rows.map((row, index) => (
            <TableRow key={row._id || row.id || row.invoicesId || row.sno || index}>
              {columns.map((column, cell) => (
                <TableCell key={cell} className={cn("h-14 px-3 py-2", alignment(column), column.wrap && "whitespace-normal",
                  column.pin === "right" && "sticky right-0 z-10 border-l bg-card")}>
                  {column.cell ? column.cell(row) : column.selector?.(row) ?? "—"}
                </TableCell>
              ))}
            </TableRow>
          )) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="text-center">
                {noDataComponent ?? <div className="grid min-h-40 place-content-center justify-items-center gap-2 text-muted-foreground"><Inbox className="size-6" />No records to display</div>}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {pagination && !progressPending && data.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
          <span>Showing {start + 1}–{start + rows.length} of {data.length}</span>
          <div className="flex items-center gap-2">
            <label htmlFor={pageSizeId} className="hidden shrink-0 sm:inline">Rows per page</label>
            <NativeSelect id={pageSizeId} aria-label="Rows per page" className="h-8 text-xs" containerClassName="w-17" value={pageSize}
              onChange={(event) => { setPageSize(Number(event.target.value)); setPageNumber(1); }}>
              {[10, 25, 50].map((size) => <option key={size}>{size}</option>)}
            </NativeSelect>
            <Button type="button" size="icon-sm" variant="outline" aria-label="Previous page" disabled={page <= 1} onClick={() => setPageNumber(page - 1)}><ChevronLeft /></Button>
            <Button type="button" size="icon-sm" variant="outline" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPageNumber(page + 1)}><ChevronRight /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
