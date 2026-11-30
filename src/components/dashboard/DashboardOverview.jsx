import { Link } from "react-router-dom";
import { ArrowRight, Boxes, Building2, CircleCheck, ClipboardList, FilePlus2, FileText, Plus, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import RevenueChart from "./RevenueChart";
import SummaryCard from "./SummaryCard";

const number = new Intl.NumberFormat("en-PK");
const money = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });

export default function DashboardOverview({ user, stats }) {
  const isAdmin = user?.role === "admin";
  const root = isAdmin ? "/admin-dashboard" : "/seller-dashboard";
  const total = Number(stats.totalInvoices) || 0;
  const published = Number(stats.publishedInvoices) || 0;
  const pending = Number(stats.unpublishedInvoices) || 0;
  const completion = total ? Math.min(100, Math.round(published / total * 100)) : 0;
  const metrics = [
    { label: "Total invoices", value: total, icon: FileText, color: "bg-blue-50 text-blue-700", path: "/invoice" },
    { label: "Published", value: published, icon: CircleCheck, color: "bg-emerald-50 text-emerald-700", path: "/invoice?status=published" },
    { label: "Unpublished", value: pending, icon: ClipboardList, color: "bg-amber-50 text-amber-700", path: "/invoice?status=unpublished" },
    isAdmin
      ? { label: "Active users", value: stats.activeUsers, icon: UsersRound, color: "bg-violet-50 text-violet-700" }
      : { label: "Buyers", value: stats.totalBuyers, icon: UsersRound, color: "bg-violet-50 text-violet-700" },
  ];
  const actions = [
    { path: "/invoice/add", label: "Create invoice", icon: FilePlus2 },
    { path: "/buyer/adding", label: "Add buyer", icon: UsersRound },
    { path: "/items/add", label: "Add item", icon: Boxes },
  ];

  return (
    <div className="page-shell">
      <div className="page-container space-y-6">
        <section className="relative isolate flex min-h-39 flex-col justify-between gap-5 overflow-hidden rounded-2xl bg-[#142344] px-6 py-6 text-white sm:flex-row sm:items-end sm:px-8">
          <div className="portal-grid pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(90deg,transparent_10%,black)]" />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_20%,#416bd45c,transparent_66%)]" />
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-[2.2rem]">Dashboard overview</h1>
            <p className="mt-2 text-sm text-slate-300">
              {isAdmin ? "Manage invoicing activity across your sellers." : user?.sellerId?.sellerBusinessName || "Monitor your sales invoices and FBR submissions."}
            </p>
          </div>
          <Button asChild size="lg" className="h-10 self-start bg-white px-4 text-[#142344] hover:bg-blue-50 sm:self-end">
            <Link to={`${root}/invoice/add`}><Plus /> New invoice</Link>
          </Button>
        </section>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {metrics.map(({ label, value, icon: Icon, color, path }) => {
            const summary = <SummaryCard text={label} number={number.format(value || 0)} icon={<Icon className="size-4.5" />} bgColor={color} />;
            return isAdmin && path ? (
              <Link key={label} to={`${root}${path}`}
                className="min-w-0 rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`View ${label.toLowerCase()} (${number.format(value || 0)})`}>
                {summary}
              </Link>
            ) : <div key={label} className="min-w-0">{summary}</div>;
          })}
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(18rem,1fr)]">
          <Card className="min-w-0 gap-3">
            <CardHeader className="gap-1">
              <CardTitle>Invoiced revenue</CardTitle>
              <CardDescription>All-time total · monthly trend below</CardDescription>
              <p className="mt-1 text-[1.85rem] font-semibold tracking-[-0.04em] tabular-nums">PKR {money.format(stats.totalRevenue || 0)}</p>
            </CardHeader>
            <CardContent><RevenueChart series={stats.revenueSeries} /></CardContent>
          </Card>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
            <Card className="gap-4">
              <CardHeader className="gap-1">
                <CardTitle>Invoice status</CardTitle>
                <CardDescription>Publication across {number.format(total)} invoices</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-end justify-between gap-3">
                  <span className="text-2xl font-semibold tracking-tight">{completion}%</span>
                  <span className="text-xs text-muted-foreground">Published</span>
                </div>
                <div role="progressbar" aria-label="Invoices published" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-amber-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${completion}%` }} />
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                  <span className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full bg-emerald-500" />Published <b className="text-foreground">{number.format(published)}</b></span>
                  <span className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full bg-amber-300" />Unpublished <b className="text-foreground">{number.format(pending)}</b></span>
                </div>
              </CardContent>
            </Card>

            <Card className="gap-3">
              <CardHeader><CardTitle>Quick actions</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {actions.map(({ path, label, icon: Icon }) => (
                  <Button key={path} asChild variant="ghost" className="h-9 w-full justify-start gap-3 px-2">
                    <Link to={`${root}${path}`}><Icon className="text-primary" />{label}<ArrowRight className="ml-auto size-3.5 text-muted-foreground" /></Link>
                  </Button>
                ))}
                <Separator className="my-2" />
                {isAdmin ? (
                  <div className="flex items-center justify-between gap-2 px-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2"><Building2 className="size-4" />{number.format(stats.totalSellers || 0)} {stats.totalSellers === 1 ? "seller" : "sellers"}</span>
                    <span>{number.format(stats.totalUsers || 0)} {stats.totalUsers === 1 ? "team member" : "team members"}</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 px-2 text-xs text-muted-foreground">
                    <span>{number.format(stats.totalItems || 0)} items</span>
                    <Badge variant={user?.sellerId?.hasFbrToken ? "secondary" : "outline"}>
                      {user?.sellerId?.hasFbrToken ? "FBR token configured" : "FBR token missing"}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
