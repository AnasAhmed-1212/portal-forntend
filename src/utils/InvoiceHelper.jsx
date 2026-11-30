import { API_BASE_URL } from "../lib/api";
import axios from "axios";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { Ellipsis, Eye, Pencil, Send, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useWorkspaceFeedback } from "@/components/shared/WorkspaceFeedback";
import { toast } from "sonner";

const requestWithFallback = (requestFactory) => requestFactory(API_BASE_URL);

export const getInvoiceStatus = (invoice) => {
  if (invoice.fbrPostPending) return "Awaiting FBR confirmation";
  if (!invoice.isPublished) return "Pending";
  return invoice.invoiceNumber || invoice.fbrResponse?.invoiceNumber ? "Published" : "Awaiting FBR confirmation";
};

/* ==============================
   TABLE COLUMNS FOR INVOICE
================================ */
const sellerColumn = {
  name: "Seller",
  selector: (row) => row.sellerBusinessName,
  sortable: true,
  cell: (row) => <span className="block max-w-42 truncate" title={row.sellerBusinessName}>{row.sellerBusinessName || "—"}</span>,
};

export const invoiceColumns = [
  { name: "No.", selector: (row) => row.sno, width: "54px" },
  {
    name: "QR",
    width: "72px",
    cell: (row) => {
      const qrData = row.qrValue || row.invoiceNumber || row.invoicesId;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=64x64&data=${encodeURIComponent(qrData)}`;
      return <img src={qrUrl} alt="Invoice QR" loading="lazy" width="44" height="44" className="size-11 rounded border bg-white p-0.5" />;
    },
  },
  { name: "Invoice ID", selector: (row) => row.invoicesId, sortable: true,
    cell: (row) => <span className="block max-w-33 truncate" title={row.invoicesId}>{row.invoicesId}</span> },
  {
    name: "Invoice Number",
    selector: (row) => row.invoiceNumber,
    sortable: true,
    minWidth: "160px",
    cell: (row) => (
      <span className={`text-sm ${row.status === "Published" && row.invoiceNumber ? "font-semibold text-slate-700" : "text-slate-300"}`}>
        {row.status === "Published" && row.invoiceNumber ? row.invoiceNumber : ""}
      </span>
    ),
  },
  { name: "Buyer", selector: (row) => row.buyerBusinessName, sortable: true,
    cell: (row) => <span className="block max-w-42 truncate" title={row.buyerBusinessName}>{row.buyerBusinessName}</span> },
  { name: "Date", selector: (row) => row.invoiceDate, sortable: true },
  {
    name: "Status",
    selector: (row) => row.status,
    cell: (row) => (
      <Badge variant={row.status === "Published" ? "secondary" : "outline"} className={row.status === "Published" ? "text-emerald-700" : "text-amber-700"}>
        {row.status}
      </Badge>
    ),
  },
  { name: "Scenario", selector: (row) => row.scenarioId },
  { name: "Amount", selector: (row) => row.amount, right: true },
  {
    name: "Actions",
    cell: (row) => row.action,
    right: true,
    width: "140px",
    pin: "right",
  },
];

export const adminInvoiceColumns = [
  ...invoiceColumns.slice(0, 4), sellerColumn, ...invoiceColumns.slice(4),
];

export const InvoiceButtons = ({ _id, invoiceStatus, updatedAt, onInvoicePublished }) => {
  const { confirm, showDetails } = useWorkspaceFeedback();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [status, setStatus] = useState(invoiceStatus);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = user?.role === "admin";
  const viewPath = isAdmin ? `/admin-dashboard/invoice/view/${_id}` : `/seller-dashboard/invoice/view/${_id}`;
  const editPath = isAdmin ? `/admin-dashboard/invoice/edit/${_id}` : `/seller-dashboard/invoice/edit/${_id}`;

  useEffect(() => {
    setStatus(invoiceStatus);
  }, [invoiceStatus]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await requestWithFallback((baseUrl) =>
        axios.post(
          `${baseUrl}/api/create/${_id}/publish`,
          { updatedAt },
          {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          }
        )
      );

      if (response.data.success) {
        setStatus("Published");
        if (typeof onInvoicePublished === "function") {
          onInvoicePublished(_id);
        }
        const responseText = JSON.stringify(response.data.fbrResponse || {}, null, 2);
        showDetails({ title: "Invoice published", message: response.data.message || "FBR accepted the invoice.",
          text: `FBR API Response\n${responseText}` });
      }
    } catch (error) {
      const apiError = error.response?.data;
      if (apiError?.fbrPostPending) setStatus("Awaiting FBR confirmation");
      const fbrResponseText = apiError?.fbrResponse
        ? `\n\nFBR API Response:\n${JSON.stringify(apiError.fbrResponse, null, 2)}`
        : "";
      const payloadText = apiError?.requestPayload
        ? `\n\n${apiError.phase ? "Payload Sent" : "Invoice Payload"}:\n${JSON.stringify(apiError.requestPayload, null, 2)}`
        : "";

      const httpStatus = apiError?.fbrHttpStatus ? `\n\nFBR HTTP status ${apiError.fbrHttpStatus}` : "";
      if (apiError?.phase === "publish" || apiError?.fbrPostPending || error.response?.status === 409 || !error.response) {
        onInvoicePublished?.(_id);
      }
      showDetails({ title: "Invoice publication failed", message: `${apiError?.error || "Failed to publish invoice."}${httpStatus}`,
        text: `${fbrResponseText}${payloadText}`.trim() });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const confirmDelete = await confirm("Are you sure you want to delete this invoice?");
    if (!confirmDelete) return;

    setDeleting(true);
    try {
      const response = await requestWithFallback((baseUrl) =>
        axios.delete(`${baseUrl}/api/create/${_id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        })
      );

      if (response.data.success && typeof onInvoicePublished === "function") {
        onInvoicePublished(_id);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || error.response?.data?.message || `Delete failed (${error.response?.status || "network error"})`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
      {status !== "Pending" && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate(viewPath)}
          title="View Invoice"
        >
          <Eye /> View
        </Button>
      )}

      {status === "Pending" && (
        <Button
          type="button"
          size="sm"
          onClick={handleSubmit}
          disabled={loading || deleting}
        >
          <Send /> {loading ? "Sending…" : "Publish"}
        </Button>
      )}
      {status !== "Awaiting FBR confirmation" && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="More invoice actions" disabled={loading || deleting}><Ellipsis /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {status === "Pending" && <DropdownMenuItem onSelect={() => navigate(editPath)}><Pencil /> Edit invoice</DropdownMenuItem>}
            <DropdownMenuItem variant="destructive" onSelect={handleDelete}><Trash2 /> Delete invoice</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
};
