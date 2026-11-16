import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, Fuel, Pencil, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import { useAuth } from "../../context/authContext";
import { petroleumApi, errorMessage, statusLabel } from "./petroleumUtils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";

export default function PetroleumList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const base = user?.role === "admin" ? "/admin-dashboard/petroleum" : "/seller-dashboard/petroleum";
  const [invoices, setInvoices] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState(null);
  const actionInProgress = useRef(false);
  const disabled = loading || Boolean(action);
  const columnCount = user?.role === "admin" ? 7 : 6;
  const load = useCallback(async ({ clearError = true } = {}) => {
    setLoading(true);
    if (clearError) setError("");
    try {
      const { data } = await petroleumApi("", { params: { page } });
      setInvoices(data.data); setPagination(data.pagination);
      if (page > Math.max(1, data.pagination.pages)) setPage(Math.max(1, data.pagination.pages));
    } catch (err) { setError((previous) => previous || errorMessage(err)); }
    finally { setLoading(false); }
  }, [page]);
  useEffect(() => { load(); }, [load]);
  const runAction = async (invoice, operation) => {
    if (actionInProgress.current || invoice.status !== "draft") return;
    const confirmation = operation === "publish"
      ? `Publish the saved invoice for ${invoice.payload.buyerBusinessName} to FBR production?`
      : `Delete the draft invoice for ${invoice.payload.buyerBusinessName}?`;
    if (!window.confirm(confirmation)) return;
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
  return (
    <div className="page-shell"><div className="page-container space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><Badge variant="secondary"><Fuel className="size-3" />Petroleum</Badge>
          <h1 className="page-heading mt-3">Petroleum invoices</h1>
          <p className="page-description">Create or upload petroleum invoices, validate them, and submit to FBR.</p></div>
        <div className="flex gap-2"><Button variant="outline" onClick={() => load()} disabled={disabled} aria-label="Refresh petroleum invoices"><RefreshCw className="size-4" /></Button>
          <Button asChild><Link to={`${base}/new`}><Plus className="size-4" />New / upload invoice</Link></Button></div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
      <Card className="py-0"><CardContent className="p-0">
        <Table><TableHeader><TableRow>
          <TableHead>Date</TableHead>{user?.role === "admin" && <TableHead>Seller</TableHead>}
          <TableHead>Buyer</TableHead><TableHead>Amount (PKR)</TableHead><TableHead>Status</TableHead><TableHead>FBR invoice number</TableHead><TableHead>Actions</TableHead>
        </TableRow></TableHeader><TableBody>
          {loading ? <TableRow><TableCell colSpan={columnCount} className="h-28 text-center">Loading petroleum invoices...</TableCell></TableRow>
            : invoices.length === 0 ? <TableRow><TableCell colSpan={columnCount} className="h-32 text-center text-muted-foreground">No petroleum invoices yet. Create an invoice or upload its JSON file.</TableCell></TableRow>
              : invoices.map((invoice) => <TableRow key={invoice._id}>
                <TableCell>{invoice.payload.invoiceDate}</TableCell>
                {user?.role === "admin" && <TableCell>{invoice.payload.sellerBusinessName}</TableCell>}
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
