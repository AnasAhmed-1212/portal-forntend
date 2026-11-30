import { Tabs } from "radix-ui";
import { useSearchParams } from "react-router-dom";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

const statuses = [
  { value: "all", label: "All invoices" },
  { value: "published", label: "Published" },
  { value: "unpublished", label: "Unpublished" },
];

export function invoiceFilterQuery({ status, sellerId }) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (sellerId) params.set("sellerId", sellerId);
  return params.toString();
}

export function useInvoiceFilters(enabled) {
  const [params, setParams] = useSearchParams();
  const selected = params.get("status");
  const status = enabled && statuses.some(({ value }) => value === selected) ? selected : "all";
  const sellerId = enabled ? params.get("sellerId") || "" : "";
  const setFilter = (key, value) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (!value || value === "all") next.delete(key);
      else next.set(key, value);
      return next;
    });
  };
  return { status, sellerId, setFilter };
}

export function InvoiceStatusTabs({ status, onChange, counts, disabled, children }) {
  return (
    <Tabs.Root value={status} onValueChange={onChange} className="min-w-0">
      <div className="border-b px-3 sm:px-4">
        <Tabs.List aria-label="Invoice status" className="flex flex-wrap items-center gap-1 sm:gap-3">
          {statuses.map(({ value, label }) => (
            <Tabs.Trigger key={value} value={value} disabled={disabled}
              className="flex h-11 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-1.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50 data-[state=active]:border-primary data-[state=active]:text-primary sm:px-2.5 sm:text-sm">
              {label}
              {counts && <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] leading-tight tabular-nums">{counts[value]}</span>}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>
      <Tabs.Content value={status} className="outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40">
        {children}
      </Tabs.Content>
    </Tabs.Root>
  );
}

export function InvoiceSellerFilter({ sellers, sellerId, onChange, disabled }) {
  return (
    <div className="w-full sm:max-w-60">
      <Label htmlFor="invoice-seller-filter" className="sr-only">Filter by seller</Label>
      <NativeSelect id="invoice-seller-filter" value={sellerId} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        <option value="">All sellers</option>
        {sellerId && !sellers.some((seller) => seller.id === sellerId) && <option value={sellerId}>Selected seller</option>}
        {sellers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </NativeSelect>
    </div>
  );
}
