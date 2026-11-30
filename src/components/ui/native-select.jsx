import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function NativeSelect({ className, containerClassName, children, ...props }) {
  return (
    <div className={cn("relative inline-grid w-full min-w-0 [&:has(select:disabled)]:opacity-60", containerClassName)}>
      <select
        data-slot="native-select"
        className={cn("h-10 w-full min-w-0 appearance-none rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed aria-invalid:border-destructive", className, "pr-8")}
        {...props}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
