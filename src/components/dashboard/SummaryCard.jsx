import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const SummaryCard = ({ icon, text, number, bgColor }) => (
  <Card className="min-w-0 gap-0 py-0 shadow-xs">
    <CardContent className="p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-1.5">
        <p className="text-xs font-medium text-muted-foreground sm:text-sm">{text}</p>
        <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg sm:size-9", bgColor)}>{icon}</div>
      </div>
      <p className="mt-2 text-2xl font-semibold leading-none tracking-tight tabular-nums sm:text-[1.85rem]">{number}</p>
    </CardContent>
  </Card>
);

export default SummaryCard;
