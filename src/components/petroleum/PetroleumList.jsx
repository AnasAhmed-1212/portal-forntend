import { useWorkspaceFeedback } from "@/components/shared/WorkspaceFeedback";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Eye, FileText, Fuel, Pencil, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import { useAuth } from "../../context/authContext";
import { API_BASE_URL } from "../../lib/api";
import { invoiceFilterQuery, InvoiceSellerFilter, InvoiceStatusTabs, useInvoiceFilters } from "../invoice/InvoiceFilters";
import { petroleumApi, errorMessage, statusLabel } from "./petroleumUtils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";

export default function PetroleumList() {
  const { confirm } = useWorkspaceFeedback();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const base = isAdmin ? "/admin-dashboard/petroleum" : "/seller-dashboard/petroleum";
  const { status, sellerId, setFilter } = useInvoiceFilters(isAdmin);
  const filterKey = `${status}:${sellerId}`;
  const [invoices, setInvoices] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [pageSelection, setPageSelection] = useState({ filterKey, page: 1 });
  const page = pageSelection.filterKey === filterKey ? pageSelection.page : 1;
  const setPage = useCallback((next) => setPageSelection({ filterKey, page: next }), [filterKey]);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState(null);
  const actionInProgress = useRef(false);
  const loadSequence = useRef(0);
  const disabled = loading || Boolean(action);
  const columnCount = isAdmin ? 7 : 6;
  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    axios.get(`${API_BASE_URL}/api/seller/`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      signal: controller.signal,
    }).then(({ data }) => {
      if (data.success) setSellers(data.data.map((seller) => ({
        id: String(seller._id), name: seller.sellerBusinessName,
      })).sort((a, b) => a.name.localeCompare(b.name)));
    }).catch(() => {});
    return () => controller.abort();
  }, [isAdmin]);
  const load = useCallback(async ({ clearError = true } = {}) => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    if (clearError) setError("");
    try {
      const { data } = await petroleumApi("", { params: {
        page, sellerId: sellerId || undefined, status: status === "all" ? undefined : status,
      } });
      if (sequence !== loadSequence.current) return;
      setInvoices(data.data); setPagination(data.pagination);
      if (page > Math.max(1, data.pagination.pages)) setPage(Math.max(1, data.pagination.pages));
    } catch (err) {
      if (sequence === loadSequence.current) {
        setInvoices([]);
        setPagination({ total: 0, pages: 0 });
        setError((previous) => previous || errorMessage(err));
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [page, sellerId, status, setPage]);
  useEffect(() => {
    load();
    return () => { loadSequence.current += 1; };
  }, [load]);
  const runAction = async (invoice, operation) => {
    if (actionInProgress.current || invoice.status !== "draft") return;
    const confirmation = operation === "publish"
      ? `Publish the saved invoice for ${invoice.payload.buyerBusinessName} to FBR production?`
      : `Delete the draft invoice for ${invoice.payload.buyerBusinessName}?`;
    if (!await confirm(confirmation, operation === "publish" ? { action: "Publish invoice", destructive: false } : undefined)) return;
    actionInProgress.current = true;
    setAction({ id: invoice._id, operation }); setError(""); setMessage("");
    try {
      const { data } = await petroleumApi(`/${invoice._id}${operation === "publish" ? "/publish" : ""}`, {
        method: operation === "publish" ? "POST" : "DELETE",
        ...(operation === "publish" ? { data: { updatedAt: invoice.updatedAt } } : {}),
      });
      setMessage(operation === "publish" ? `Published to FBR. Invoice number: ${data.data.invoiceNumber}` : "Draft invoice deleted.");
    } catch (err) { setError(errorMessage(err)); }
    finally {
      // Refresh even after a timeout: the server may have marked the submission uncertain.
      await load({ clearError: false });
      actionInProgress.current = false; setAction(null);
    }
  };
  const table = (
        <Table><TableHeader><TableRow>
          <TableHead>Date</TableHead>{isAdmin && <TableHead>Seller</TableHead>}
          <TableHead>Buyer</TableHead><TableHead>Amount (PKR)</TableHead><TableHead>Status</TableHead><TableHead>FBR invoice number</TableHead><TableHead>Actions</TableHead>
        </TableRow></TableHeader><TableBody>
          {loading ? <TableRow><TableCell colSpan={columnCount} className="h-28 text-center">Loading petroleum invoices...</TableCell></TableRow>
            : invoices.length === 0 ? <TableRow><TableCell colSpan={columnCount} className="h-32 text-center text-muted-foreground">
                {isAdmin ? "No petroleum invoices match these filters." : "No petroleum invoices yet. Create an invoice or upload its JSON file."}
              </TableCell></TableRow>
              : invoices.map((invoice) => <TableRow key={invoice._id}>
                <TableCell>{invoice.payload.invoiceDate}</TableCell>
                {isAdmin && <TableCell>{invoice.payload.sellerBusinessName}</TableCell>}
                <TableCell className="font-medium">{invoice.payload.buyerBusinessName}</TableCell>
                <TableCell>{(invoice.payload.items || []).reduce((sum, item) => sum + Number(item.totalValues || 0), 0).toLocaleString("en-PK", { minimumFractionDigits: 2 })}</TableCell>
                <TableCell><Badge variant={invoice.status === "uncertain" ? "destructive" : "secondary"}>{statusLabel[invoice.status]}</Badge></TableCell>
                <TableCell>{invoice.invoiceNumber || "—"}</TableCell>
                <TableCell><div className="flex items-center gap-2 whitespace-nowrap" role="group" aria-label={`Actions for ${invoice.payload.buyerBusinessName}`}>
                  {invoice.status === "draft" ? <>
                    <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => navigate(`${base}/${invoice._id}`)}><Pencil className="size-3.5" />Edit</Button>
                    <Button type="button" variant="destructive" size="sm" disabled={disabled} onClick={() => runAction(invoice, "delete")}><Trash2 className="size-3.5" />{action?.id === invoice._id && action.operation === "delete" ? "Deleting..." : "Delete"}</Button>
                    <Button type="button" size="sm" disabled={disabled} onClick={() => runAction(invoice, "publish")}><Send className="size-3.5" />{action?.id === invoice._id && action.operation === "publish" ? "Publishing..." : "Publish"}</Button>
                  </> : <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => navigate(`${base}/${invoice._id}`)}><Eye className="size-3.5" />View invoice</Button>}
                </div></TableCell>
              </TableRow>)}
        </TableBody></Table>
  );
  return (
    <div className="page-shell"><div className="page-container space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><Badge variant="secondary"><Fuel className="size-3" />Petroleum</Badge>
          <h1 className="page-heading mt-3">Petroleum invoices</h1>
          <p className="page-description">Create or upload petroleum invoices, validate them, and submit to FBR.</p></div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && <Button asChild variant="outline">
            <Link to={{ pathname: "/admin-dashboard/invoice", search: invoiceFilterQuery({ status, sellerId }) }}><FileText />Sales invoices</Link>
          </Button>}
          <Button variant="outline" onClick={() => load()} disabled={disabled} aria-label="Refresh petroleum invoices"><RefreshCw className="size-4" /></Button>
          <Button asChild><Link to={`${base}/new`}><Plus className="size-4" />New / upload invoice</Link></Button>
        </div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
      <Card className="py-0"><CardContent className="p-0">
        {isAdmin ? <>
          <div className="border-b p-4"><InvoiceSellerFilter sellers={sellers} sellerId={sellerId} disabled={Boolean(action)}
            onChange={(value) => setFilter("sellerId", value)} /></div>
          <InvoiceStatusTabs status={status} onChange={(value) => setFilter("status", value)} disabled={Boolean(action)}>
            {table}
          </InvoiceStatusTabs>
        </> : table}
      </CardContent></Card>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{pagination.total} petroleum invoices</span><div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {Math.max(1, pagination.pages)}</span>
          <Button variant="outline" size="sm" disabled={disabled || page >= pagination.pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>
    </div></div>
  );
}
