import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const statuses = {
  active: ["FBR token active", "bg-emerald-500", "text-emerald-700"],
  rejected: ["FBR token rejected", "bg-red-500", "text-destructive"],
  missing: ["FBR token missing", "bg-red-500", "text-destructive"],
  unreadable: ["Stored FBR token could not be read", "bg-red-500", "text-destructive"],
  "seller-inactive": ["Seller inactive", "bg-red-500", "text-destructive"],
  checking: ["Checking FBR token…", "bg-slate-400 motion-safe:animate-pulse", "text-muted-foreground"],
  unavailable: ["FBR token status unavailable", "bg-slate-400", "text-muted-foreground"],
};

export function SellerTokenStatus({ sellerId }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!sellerId) return;
    const controller = new AbortController();
    axios.get(`${API_BASE_URL}/api/fbr/reference/token-status`, {
      params: { sellerId },
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      signal: controller.signal,
      timeout: 20000,
    }).then(({ data }) => {
      const status = data.success && Object.hasOwn(statuses, data.status) ? data.status : "unavailable";
      if (!controller.signal.aborted) setResult({ sellerId, attempt, status });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ sellerId, attempt, status: "unavailable" });
    });
    return () => controller.abort();
  }, [sellerId, attempt]);

  if (!sellerId) return null;

  const status = result?.sellerId === sellerId && result.attempt === attempt ? result.status : "checking";
  const [label, light, text] = statuses[status];
  return (
    <div className="mt-1.5 flex min-h-6 items-center gap-2">
      <span role="status" className={cn("inline-flex items-center gap-2 text-xs font-medium", text)}>
        <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", light)} />
        {label}
      </span>
      <Button type="button" size="icon-xs" variant="ghost" aria-label="Recheck FBR token"
        title="Recheck FBR token" disabled={status === "checking"} onClick={() => setAttempt((current) => current + 1)}>
        <RefreshCw />
      </Button>
    </div>
  );
}
