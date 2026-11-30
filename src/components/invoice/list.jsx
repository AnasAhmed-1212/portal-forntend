import { API_BASE_URL } from "../../lib/api";
import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import DataTable from "@/components/ui/data-table";
import axios from "axios";
import { adminInvoiceColumns, getInvoiceStatus, invoiceColumns, InvoiceButtons } from "../../utils/InvoiceHelper.jsx";
import { useAuth } from "../../context/authContext";
import { Fuel, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { invoiceFilterQuery, InvoiceSellerFilter, InvoiceStatusTabs, useInvoiceFilters } from "./InvoiceFilters";


const InvoiceList = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isAdmin = user?.role === "admin";
  const { status, sellerId, setFilter } = useInvoiceFilters(isAdmin);
  const addInvoicePath = isAdmin ? "/admin-dashboard/invoice/add" : "/seller-dashboard/invoice/add";

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      const { data: response } = await axios.get(`${API_BASE_URL}/api/create/`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });

      if (response.success) {
        const data = (response.data || []).map((inv, index) => {
          const totalAmount =
            inv.items?.reduce((sum, item) => sum + (Number(item.totalValues) || 0), 0) || 0;
          const status = getInvoiceStatus(inv);

          return {
            ...inv,
            sellerId: String(inv.sellerId?._id || inv.sellerId || ""),
            sno: index + 1,
            invoicesId: inv._id,
            invoiceNumber: inv.invoiceNumber || inv.fbrResponse?.invoiceNumber || "",
            qrValue: inv.invoiceNumber || inv?.fbrResponse?.invoiceNumber || inv._id,
            buyerBusinessName: inv.buyerBusinessName || "N/A",
            invoiceDate: inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString("en-GB") : "N/A",
            amount: totalAmount.toFixed(2),
            scenarioId: inv.scenarioId || "N/A",
            status,
            action: <InvoiceButtons _id={inv._id} invoiceStatus={status} updatedAt={inv.updatedAt} onInvoicePublished={fetchInvoices} />,
          };
        });
        setInvoices(data);
      } else {
        setInvoices([]);
        setErrorMessage(response.error || "Unable to load invoices right now.");
      }
    } catch (error) {
      console.error("Fetch Error:", error);
      setInvoices([]);
      setErrorMessage(error.response?.data?.error || error.response?.data?.message || "Unable to load invoices right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const sellers = useMemo(() => {
    const names = new Map();
    for (const invoice of invoices) {
      if (invoice.sellerId && !names.has(invoice.sellerId)) {
        names.set(invoice.sellerId, invoice.sellerBusinessName || "Unnamed seller");
      }
    }
    return Array.from(names, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [invoices]);

  const sellerInvoices = useMemo(() => sellerId
    ? invoices.filter((invoice) => invoice.sellerId === sellerId)
    : invoices, [invoices, sellerId]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sellerInvoices.filter((invoice) => {
      const published = invoice.status === "Published";
      if (status !== "all" && published !== (status === "published")) return false;
      return !query || [invoice.invoiceType, invoice.sellerBusinessName, invoice.buyerBusinessName,
        invoice.scenarioId, invoice.invoiceNumber, invoice.invoicesId].some((field) =>
        String(field ?? "").toLowerCase().includes(query));
    });
  }, [sellerInvoices, search, status]);

  const stats = useMemo(() => {
    const totalRevenue = sellerInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const publishedCount = sellerInvoices.filter((inv) => inv.status === "Published").length;
    const unpublishedCount = sellerInvoices.length - publishedCount;

    return {
      totalRevenue,
      publishedCount,
      unpublishedCount,
      totalInvoices: sellerInvoices.length,
    };
  }, [sellerInvoices]);
  const table = (
    <DataTable key={`${status}:${sellerId}`}
      columns={isAdmin ? adminInvoiceColumns : invoiceColumns}
      data={filtered}
      pagination
      progressPending={loading}
      noDataComponent={
        <div className="py-10 text-center text-muted-foreground">
          {errorMessage || "No invoices match these filters."}
        </div>
      }
    />
  );

  return (
    <div className="page-shell">
      <div className="page-container">
        <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Badge variant="secondary" className="mb-3">Digital invoicing</Badge>
            <h1 className="page-heading">{isAdmin ? "Seller invoices" : "Invoice history"}</h1>
            <p className="page-description">{isAdmin ? "Review sales invoices and their FBR status across all sellers." : "Manage and track generated sales tax invoices."}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && <Button asChild variant="outline" className="h-10">
              <Link to={{ pathname: "/admin-dashboard/petroleum", search: invoiceFilterQuery({ status, sellerId }) }}><Fuel />Petroleum invoices</Link>
            </Button>}
            <Button asChild size="lg" className="h-10"><Link to={addInvoicePath}><Plus />Create invoice</Link></Button>
          </div>
        </div>

        <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total invoices", stats.totalInvoices, "text-foreground"],
            ["Not published", stats.unpublishedCount, "text-amber-600"],
            ["Published", stats.publishedCount, "text-emerald-600"],
            ["Revenue", `PKR ${stats.totalRevenue.toLocaleString()}`, "text-primary"],
          ].map(([label, value, color]) => (
            <Card key={label} className="gap-0 py-0"><CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
              <p className={`mt-1 text-2xl font-semibold tracking-tight ${color}`}>{value}</p>
            </CardContent></Card>
          ))}
        </div>

        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="flex flex-wrap gap-3 border-b p-4">
            <div className="relative w-full md:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search invoices"
                placeholder={isAdmin ? "Search by seller, buyer, or invoice number…" : "Search by buyer, type, or ID…"}
                className="h-10 pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            {isAdmin && <InvoiceSellerFilter sellers={sellers} sellerId={sellerId}
              onChange={(value) => setFilter("sellerId", value)} />}
          </CardContent>
          <CardContent className="p-0">
            {isAdmin ? (
              <InvoiceStatusTabs status={status} onChange={(value) => setFilter("status", value)}
                counts={loading ? undefined : { all: stats.totalInvoices, published: stats.publishedCount, unpublished: stats.unpublishedCount }}>
                {table}
              </InvoiceStatusTabs>
            ) : table}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default InvoiceList;
