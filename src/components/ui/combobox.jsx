import { useDeferredValue, useId, useMemo, useState } from "react";
import { Command } from "cmdk";
import { Popover } from "radix-ui";
import { Check, ChevronsUpDown, LoaderCircle, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const RESULT_LIMIT = 75;

export function Combobox({
  options = [], value, onChange, placeholder = "Select an option", isClearable,
  isLoading, isDisabled, className, inputId, noOptionsMessage,
}) {
  const generatedId = useId();
  const id = inputId || generatedId;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const matches = useMemo(() => options.filter(({ label, value: optionValue }) =>
    String(label ?? optionValue).toLowerCase().includes(search)
  ), [options, search]);

  function changeOpen(nextOpen) {
    setOpen(nextOpen);
    if (!nextOpen) setQuery("");
  }

  function pick(option) {
    onChange(option);
    changeOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <div className={cn("relative min-w-0", className)}>
        <Popover.Trigger asChild>
          <Button id={id} type="button" variant="outline" disabled={isDisabled || isLoading}
            aria-label={value?.label ? `${placeholder} · ${value.label}` : placeholder}
            className={cn("h-10 w-full justify-between gap-2 bg-card px-3 text-left font-normal", value && isClearable && "[&>span]:mr-6", !value && "text-muted-foreground")}>
            <span className="min-w-0 truncate">{value?.label || (isLoading ? "Loading options…" : placeholder)}</span>
            {isLoading ? <LoaderCircle className="size-4 animate-spin" /> : <ChevronsUpDown className="size-3.5 opacity-60" />}
          </Button>
        </Popover.Trigger>
        {value && isClearable && !isDisabled && (
          <Button type="button" variant="ghost" size="icon-xs" aria-label="Clear selection"
            className="absolute right-7 top-1/2 -translate-y-1/2 text-muted-foreground"
            onClick={() => { pick(null); document.getElementById(id)?.focus(); }}>
            <X />
          </Button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content aria-label={placeholder} align="start" sideOffset={5} collisionPadding={8}
          className="z-50 w-[max(16rem,var(--radix-popover-trigger-width))] max-w-[calc(100vw-1rem)] rounded-xl border bg-popover text-popover-foreground shadow-xl">
          <Command shouldFilter={false} label={placeholder} className="overflow-hidden rounded-xl">
            <div className="flex items-center gap-2 border-b px-3">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <Command.Input value={query} onValueChange={setQuery} placeholder="Search options…"
                className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            </div>
            <Command.List className="max-h-[min(17rem,var(--radix-popover-content-available-height))] overflow-y-auto p-1.5">
              <Command.Empty className="p-4 text-center text-sm text-muted-foreground">
                {noOptionsMessage?.() ?? "No matching options"}
              </Command.Empty>
              {matches.slice(0, RESULT_LIMIT).map((option, index) => (
                <Command.Item key={`${option.value}-${index}`} value={String(index)} onSelect={() => pick(option)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground">
                  <Check className={cn("size-4 shrink-0 text-primary", value?.value !== option.value && "invisible")} />
                  <span>{option.label}</span>
                </Command.Item>
              ))}
            </Command.List>
            {matches.length > RESULT_LIMIT && <p className="border-t px-3 py-2 text-xs text-muted-foreground">Search to narrow {matches.length.toLocaleString()} options.</p>}
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
