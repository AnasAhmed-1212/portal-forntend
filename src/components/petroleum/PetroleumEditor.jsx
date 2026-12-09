import { useWorkspaceFeedback } from "@/components/shared/WorkspaceFeedback";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Download, Plus, Save, Send, ShieldCheck, Trash2, Upload } from "lucide-react";
import { API_BASE_URL } from "../../lib/api";
import { useAuth } from "../../context/authContext";
import { petroleumApi, errorMessage, statusLabel, newPetroleumPayload, newPetroleumItem, downloadJson } from "./petroleumUtils";
import { buyerInvoiceFields, calculatePetroleumLine, cataloguePetroleumLine, formatPetroleumRate, petroleumTaxPercent, restorePetroleumLinks } from "./petroleumForm";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const idOf = (value) => String(value?._id || value || "");
const sellerFields = (seller) => seller ? {
  sellerNTNCNIC: seller.sellerNTNCNIC, sellerBusinessName: seller.sellerBusinessName,
  sellerProvince: seller.sellerProvince, sellerAddress: seller.sellerAddress,
} : {};
const money = (value) => "PKR " + (Number(value) || 0).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numericValue = (event) => event.target.value === "" ? "" : Number(event.target.value);
const levyOptions = ["No Levy", "Direct Sale", "Retail Sale", "Differential"];
const additionalAmounts = [
  ["salesTaxWithheldAtSource", "Sales tax withheld at source"],
  ["fedPayable", "FED payable"],
];
function Field({ label, id, ...props }) {
  return <div className="space-y-1.5"><Label htmlFor={id} className="text-[11px] font-medium uppercase text-slate-500">{label}</Label><Input id={id} className="h-10 bg-slate-50/80 text-sm" {...props} /></div>;
}

export default function PetroleumEditor() {
  const { confirm } = useWorkspaceFeedback();
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const base = isAdmin ? "/admin-dashboard/petroleum" : "/seller-dashboard/petroleum";
  const [payload, setPayload] = useState(newPetroleumPayload);
  const [record, setRecord] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [products, setProducts] = useState([]);
  const [sellerId, setSellerId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const [itemLinks, setItemLinks] = useState([{ itemId: null, unitPrice: 0 }]);
  const [activeItem, setActiveItem] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [message, setMessage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [importText, setImportText] = useState("");
  const [fbrResponse, setFbrResponse] = useState(null);
  const readOnly = Boolean(record && record.status !== "draft");
  const selectedSeller = isAdmin ? sellers.find((seller) => seller._id === sellerId) : user?.sellerId;
  const selectedSellerId = idOf(selectedSeller);
  const scopedBuyers = buyers.filter((buyer) => idOf(buyer.sellerId) === selectedSellerId);
  const scopedProducts = products.filter((product) => idOf(product.sellerId) === selectedSellerId &&
    String(product.itemSaleType || "").trim().toLowerCase() === "petroleum products");
  const displayedPayload = readOnly ? payload : { ...payload, ...sellerFields(selectedSeller) };
  const currentItem = payload.items[activeItem] || payload.items[0];
  const levyValue = levyOptions.find((option) => option.toLowerCase() === String(currentItem.petroleumLevyOn ?? "").trim().toLowerCase()) || "";
  const fbrItemStatuses = fbrResponse?.validationResponse?.invoiceStatuses;
  const fixedPriceRejected = !dirty && Array.isArray(fbrItemStatuses) &&
    fbrItemStatuses.some((item) => item?.errorCode === "0090" && Number(item.itemSNo) === activeItem + 1);
  const currentLink = itemLinks[activeItem] || {};
  const totals = payload.items.reduce((sum, item) => ({
    subtotal: sum.subtotal + (Number(item.valueSalesExcludingST) || 0),
    tax: sum.tax + (Number(item.salesTaxApplicable) || 0),
    extra: sum.extra + (Number(item.extraTax) || 0),
    further: sum.further + (Number(item.furtherTax) || 0),
    fed: sum.fed + (Number(item.fedPayable) || 0),
    grand: sum.grand + (Number(item.totalValues) || 0),
  }), { subtotal: 0, tax: 0, extra: 0, further: 0, fed: 0, grand: 0 });

  const acceptRecord = (invoice) => {
    setRecord(invoice); setPayload(invoice.payload); setSellerId(idOf(invoice.sellerId));
    setBuyerId(idOf(invoice.buyerId)); setItemLinks(restorePetroleumLinks(invoice.payload, invoice.itemLinks));
    const response = invoice.fbrResponse || invoice.validationResponse;
    const statuses = response?.validationResponse?.invoiceStatuses;
    const rejectedItem = Array.isArray(statuses) ? Number(statuses.find((item) => item?.errorCode === "0090")?.itemSNo) : 0;
    setDirty(false);
    setActiveItem(Number.isInteger(rejectedItem) && rejectedItem > 0 && rejectedItem <= invoice.payload.items.length ? rejectedItem - 1 : 0);
    setFbrResponse(response);
  };
  const loadRecord = useCallback(async () => {
    if (!id) return;
    const { data } = await petroleumApi("/" + id);
    acceptRecord(data.data);
  }, [id]);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setMessage(""); setRecord(null); setDirty(false); setFbrResponse(null);
    setPayload(newPetroleumPayload()); setSellerId(""); setBuyerId(""); setActiveItem(0);
    setItemLinks([{ itemId: null, unitPrice: 0 }]); setImportText(""); setLookupError("");
    const load = async () => {
      try {
        const config = { headers: { Authorization: "Bearer " + localStorage.getItem("token") } };
        const results = await Promise.allSettled([
          axios.get(API_BASE_URL + "/api/buyer/", config),
          axios.get(API_BASE_URL + "/api/items/add", config),
          isAdmin ? axios.get(API_BASE_URL + "/api/seller/", config) : Promise.resolve(null),
          id ? petroleumApi("/" + id) : Promise.resolve(null),
        ]);
        if (!active) return;
        const [buyerResult, itemResult, sellerResult, invoiceResult] = results;
        if (buyerResult.status === "fulfilled") setBuyers(buyerResult.value.data.data || []);
        if (itemResult.status === "fulfilled") setProducts(itemResult.value.data.data || []);
        if (sellerResult.status === "fulfilled" && sellerResult.value) setSellers(sellerResult.value.data.data || []);
        if (results.slice(0, isAdmin ? 3 : 2).some((result) => result.status === "rejected")) {
          setLookupError("Some saved buyer, item, or seller details could not be loaded. Refresh the page to retry.");
        }
        if (id) {
          if (invoiceResult.status === "rejected") throw invoiceResult.reason;
          acceptRecord(invoiceResult.value.data.data);
        }
      } catch (err) { if (active) setError(errorMessage(err)); }
      finally { if (active) setLoading(false); }
    };
    load();
    return () => { active = false; };
  }, [id, isAdmin]);

  const markDirty = () => { setDirty(true); setMessage(""); };
  const update = (key, value) => { setPayload((prev) => ({ ...prev, [key]: value })); markDirty(); };
  const changeBuyer = (value) => {
    setBuyerId(value);
    const buyer = scopedBuyers.find((entry) => entry._id === value);
    setPayload((prev) => ({ ...prev, ...(buyer ? buyerInvoiceFields(buyer) : {
      buyerNTNCNIC: "", buyerBusinessName: "", buyerProvince: "", buyerAddress: "", buyerRegistrationType: "Unregistered",
    }) }));
    markDirty();
  };
  const changeSeller = (value) => {
    setSellerId(value); setBuyerId(""); setActiveItem(0);
    setItemLinks([{ itemId: null, unitPrice: 0 }]);
    setPayload((prev) => ({ ...newPetroleumPayload(), invoiceType: prev.invoiceType, invoiceDate: prev.invoiceDate, invoiceRefNo: prev.invoiceRefNo }));
    markDirty();
  };
  const updateItem = (index, key, value, recalculate = false) => {
    setActiveItem(index);
    setPayload((prev) => ({ ...prev, items: prev.items.map((item, row) => {
      if (row !== index) return item;
      const next = { ...item, [key]: value };
      return recalculate ? calculatePetroleumLine(next, itemLinks[index]?.unitPrice || 0) : next;
    }) }));
    markDirty();
  };
  const changePrice = (index, price) => {
    setActiveItem(index);
    setItemLinks((prev) => prev.map((link, row) => row === index ? { ...link, unitPrice: price } : link));
    setPayload((prev) => ({ ...prev, items: prev.items.map((item, row) => row === index ? calculatePetroleumLine(item, price) : item) }));
    markDirty();
  };
  const selectProduct = (index, value) => {
    const product = scopedProducts.find((entry) => entry._id === value);
    const price = product ? Number(product.sellingPrice) || 0 : 0;
    const item = product ? calculatePetroleumLine(cataloguePetroleumLine(product, Number(payload.items[index].quantity) || 1), price) : newPetroleumItem();
    setItemLinks((prev) => prev.map((link, row) => row === index ? { itemId: product?._id || null, unitPrice: price } : link));
    setPayload((prev) => ({ ...prev, items: prev.items.map((entry, row) => row === index ? item : entry) }));
    setActiveItem(index); markDirty();
  };
  const addItem = () => {
    setActiveItem(payload.items.length);
    setPayload((prev) => ({ ...prev, items: [...prev.items, newPetroleumItem()] }));
    setItemLinks((prev) => [...prev, { itemId: null, unitPrice: 0 }]); markDirty();
  };
  const removeItem = (index) => {
    setPayload((prev) => ({ ...prev, items: prev.items.filter((_, row) => row !== index) }));
    setItemLinks((prev) => prev.filter((_, row) => row !== index));
    setActiveItem((current) => Math.max(0, current > index ? current - 1 : Math.min(current, payload.items.length - 2)));
    markDirty();
  };
  const applyImport = (json) => {
    try {
      const imported = JSON.parse(json);
      if (!imported || typeof imported !== "object" || Array.isArray(imported) || !Array.isArray(imported.items) || !imported.items.length || imported.items.length > 100) throw new Error("Upload one invoice object with 1–100 items.");
      if (imported.scenarioId !== undefined && imported.scenarioId !== "SN012") throw new Error("Only petroleum scenario SN012 is supported here.");
      if (imported.items.some((item) => !item || typeof item !== "object" || Array.isArray(item) || item.saleType !== "Petroleum Products")) throw new Error("Every item must use the Petroleum Products sale type.");
      const value = { ...newPetroleumPayload(), ...imported, items: imported.items.map((item) => ({ ...newPetroleumItem(), ...item })) };
      delete value.scenarioId;
      setPayload(value); setBuyerId(""); setItemLinks(restorePetroleumLinks(value)); setActiveItem(0); markDirty(); setError("");
      setMessage("Imported. Review the details, or select saved buyers and items, then save the invoice.");
      if (isAdmin && !id) {
        const match = sellers.find((seller) => seller.sellerNTNCNIC.replace(/[\s-]/g, "").toUpperCase() === String(imported.sellerNTNCNIC || "").replace(/[\s-]/g, "").toUpperCase());
        setSellerId(match?._id || "");
      }
    } catch (err) { setError(err instanceof SyntaxError ? "The invoice is not valid JSON." : err.message); }
  };
  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 90 * 1024) setError("Upload an invoice JSON file smaller than 90 KB.");
    else applyImport(await file.text());
    event.target.value = "";
  };
  const save = async (event) => {
    event.preventDefault(); setBusy("save"); setError(""); setMessage("");
    try {
      if (!selectedSeller?.isActive) throw new Error("Select an active seller before saving.");
      if (!payload.buyerBusinessName) throw new Error("Select a buyer.");
      if (payload.items.some((item) => !item.productDescription.trim() || !item.hsCode || !item.uoM || !item.rate)) throw new Error("Select a petroleum item for every row, or complete the imported item details.");
      const uploadedNTN = String(payload.sellerNTNCNIC || "").replace(/[\s-]/g, "").toUpperCase();
      if (uploadedNTN && uploadedNTN !== selectedSeller.sellerNTNCNIC.replace(/[\s-]/g, "").toUpperCase()) throw new Error("The uploaded seller NTN/CNIC does not match the selected seller.");
      const { data } = await petroleumApi(id ? "/" + id : "", { method: id ? "PUT" : "POST", data: {
        sellerId: selectedSeller._id, buyerId: buyerId || null, itemLinks, payload: displayedPayload, updatedAt: record?.updatedAt,
      } });
      acceptRecord(data.data);
      if (!id) navigate(base + "/" + data.data._id, { replace: true });
      else setMessage("Invoice saved.");
    } catch (err) { setError(err.response ? errorMessage(err) : err.message); }
    finally { setBusy(""); }
  };
  const run = async (operation) => {
    if (operation === "publish" && !await confirm("Send this saved petroleum invoice to FBR production.", { action: "Publish invoice", destructive: false })) return;
    setBusy(operation); setError(""); setMessage("");
    try {
      const { data } = await petroleumApi("/" + id + "/" + operation, { method: "POST", data: { updatedAt: record.updatedAt } });
      acceptRecord(data.data);
      setMessage(operation === "publish" ? "Published. FBR invoice: " + data.data.invoiceNumber : "FBR validation passed. The invoice has not been published.");
    } catch (err) {
      setError(errorMessage(err));
      try { await loadRecord(); } catch { /* Keep the original operation error. */ }
      if (err.response?.data?.fbrResponse) setFbrResponse(err.response.data.fbrResponse);
    } finally { setBusy(""); }
  };
  const remove = async () => {
    if (!await confirm("Delete this petroleum draft?")) return;
    setBusy("delete"); setError("");
    try { await petroleumApi("/" + id, { method: "DELETE" }); navigate(base); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(""); }
  };
  if (loading) return <div className="page-shell"><p role="status">Loading petroleum invoice...</p></div>;
  if (id && !record) return <div className="page-shell space-y-4"><Button asChild variant="outline"><Link to={base}>Back to petroleum invoices</Link></Button><Alert variant="destructive"><AlertDescription>{error || "Invoice not found"}</AlertDescription></Alert></div>;

  return <div className="page-shell"><div className="page-container space-y-4">
    <Button asChild variant="ghost" className="px-0"><Link to={base}><ArrowLeft className="size-4" />Petroleum invoices</Link></Button>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {lookupError && <Alert variant="destructive"><AlertDescription>{lookupError}</AlertDescription></Alert>}
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    {record?.status === "uncertain" && <Alert variant="destructive"><AlertDescription>FBR acceptance is unconfirmed. Do not resubmit. Ask your administrator to check this invoice in FBR/IRIS.</AlertDescription></Alert>}
    {record?.status === "submitting" && <Alert><AlertDescription>Submission is in progress. Reload to check its result before taking any further action.</AlertDescription></Alert>}
    <form onSubmit={save} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-5 lg:px-6">
        <div><h1 className="text-xl font-semibold text-slate-900">{readOnly ? "Petroleum Invoice" : id ? "Edit Sale Invoice" : "Create Sale Invoice"}</h1>
          <p className="mt-1 text-xs text-slate-500">{displayedPayload.sellerBusinessName || "Petroleum invoicing"}{displayedPayload.sellerNTNCNIC ? " · NTN " + displayedPayload.sellerNTNCNIC : ""}</p></div>
        <div className="flex gap-2"><Badge variant="secondary">Petroleum</Badge><Badge variant={record?.status === "uncertain" ? "destructive" : "outline"}>{statusLabel[record?.status] || "New draft"}</Badge></div>
      </div>
      {record?.invoiceNumber && <div className="border-b bg-emerald-50 px-6 py-3 text-sm font-medium text-emerald-800">FBR invoice number: {record.invoiceNumber}</div>}
      <fieldset disabled={readOnly || Boolean(busy)} className="min-w-0">
        <div className="grid min-w-0 grid-cols-1 gap-5 p-5 md:grid-cols-3 lg:p-6">
          <div className="min-w-0 space-y-4">
            <div className="space-y-1.5"><Label htmlFor="petroleum-type" className="text-[11px] uppercase text-slate-500">Invoice type</Label><NativeSelect id="petroleum-type" className="form-control bg-slate-50/80" value={payload.invoiceType} onChange={(event) => update("invoiceType", event.target.value)}><option>Sale Invoice</option><option>Debit Note</option></NativeSelect></div>
            <div className="space-y-1.5"><Label htmlFor="petroleum-buyer" className="text-[11px] uppercase text-slate-500">Buyer</Label>
              {readOnly ? <Input id="petroleum-buyer" value={payload.buyerBusinessName} readOnly /> :
                <NativeSelect id="petroleum-buyer" className="form-control bg-slate-50/80" required value={buyerId || (payload.buyerBusinessName ? "__snapshot" : "")} onChange={(event) => changeBuyer(event.target.value)} disabled={!selectedSellerId}>
                  <option value="">Select a Buyer</option>
                  {(!buyerId && payload.buyerBusinessName) && <option value="__snapshot">{payload.buyerBusinessName} (imported / saved)</option>}
                  {buyerId && !scopedBuyers.some((buyer) => buyer._id === buyerId) && <option value={buyerId}>{payload.buyerBusinessName} (saved buyer)</option>}
                  {scopedBuyers.map((buyer) => <option key={buyer._id} value={buyer._id}>{buyer.buyerName} — {buyer.buyerBusinessName}</option>)}
                </NativeSelect>}
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"><span className="block text-[10px] font-medium uppercase text-slate-400">Buyer NTN / CNIC</span><span id="petroleum-buyer-ntn" className="mt-0.5 block text-xs font-medium text-slate-700">{payload.buyerBusinessName ? payload.buyerNTNCNIC || "Unregistered — not provided" : "Select a buyer"}</span>
                {payload.buyerBusinessName && <p className="mt-1 text-[11px] text-slate-500">{payload.buyerRegistrationType} · {payload.buyerProvince}<br />{payload.buyerAddress}</p>}</div>
              {!readOnly && selectedSellerId && !scopedBuyers.length && <p className="text-xs text-slate-500">No saved buyers. <Link className="text-blue-600 underline" to={isAdmin ? "/admin-dashboard/buyer/adding/" : "/seller-dashboard/buyer/adding/"}>Add a buyer</Link></p>}
            </div>
          </div>
          <div className="min-w-0 space-y-4">
            <Field id="petroleum-date" label="Invoice date" type="date" required value={payload.invoiceDate} onChange={(event) => update("invoiceDate", event.target.value)} />
            <Field id="petroleum-ref" label={payload.invoiceType === "Debit Note" ? "Original FBR invoice number" : "Invoice reference no"} placeholder="Optional Ref No" required={payload.invoiceType === "Debit Note"} value={payload.invoiceRefNo} onChange={(event) => update("invoiceRefNo", event.target.value)} />
            <div className="space-y-1.5">
              <Label htmlFor="petroleum-levy" className="text-[11px] font-medium uppercase text-slate-500">Petroleum Levy Rate (item {activeItem + 1})</Label>
              {readOnly ? <Input id="petroleum-levy" value={currentItem.petroleumLevyOn ?? ""} readOnly /> :
                <NativeSelect id="petroleum-levy" className="form-control bg-slate-50/80" value={levyValue} aria-describedby="petroleum-levy-help" onChange={(event) => updateItem(activeItem, "petroleumLevyOn", event.target.value)}>
                  <option value="">Select levy rate</option>
                  {levyOptions.map((option) => <option key={option}>{option}</option>)}
                </NativeSelect>}
              {!readOnly && <p id="petroleum-levy-help" className="text-[11px] text-slate-500">Choose the same levy category as in IRIS. Select No Levy only where none applies.</p>}
            </div>
            <div className="space-y-1.5">
              <Field id="petroleum-fixed-price" label={`Fixed / Notified Value or Retail Price (item ${activeItem + 1})`}
                type="number" min="0" step="any" value={currentItem.fixedNotifiedValueOrRetailPrice ?? ""}
                aria-invalid={fixedPriceRejected || undefined} aria-describedby="petroleum-fixed-price-help"
                onChange={(event) => updateItem(activeItem, "fixedNotifiedValueOrRetailPrice", numericValue(event))} />
              {!readOnly && <p id="petroleum-fixed-price-help" className={fixedPriceRejected ? "text-xs text-red-600" : "text-[11px] text-slate-500"}>
                {fixedPriceRejected ? "FBR flagged this value (0090). Enter the applicable amount or check the item's HS code and sale type in IRIS." : "Enter the applicable notified value or retail price. Use 0 when this field does not apply."}
              </p>}
            </div>
          </div>
          <div className="min-w-0 space-y-4">
            <Field id="petroleum-scenario" label="Scenario ID" value="SN012" readOnly />
            <Field id="petroleum-description" label={"Product description (item " + (activeItem + 1) + ")"} list="petroleum-descriptions" placeholder="Select or enter product description" value={currentItem.productDescription} onChange={(event) => updateItem(activeItem, "productDescription", event.target.value)} />
            <datalist id="petroleum-descriptions">{scopedProducts.map((product) => <option key={product._id} value={product.itemName} />)}</datalist>
            {isAdmin && <div className="space-y-1.5"><Label htmlFor="petroleum-seller" className="text-[11px] uppercase text-slate-500">Seller</Label><NativeSelect id="petroleum-seller" className="form-control bg-slate-50/80" required disabled={Boolean(id)} value={sellerId} onChange={(event) => changeSeller(event.target.value)}><option value="">Select a Seller</option>{sellers.filter((seller) => seller.isActive || seller._id === sellerId).map((seller) => <option key={seller._id} value={seller._id}>{seller.sellerBusinessName}{!seller.isActive ? " (Inactive)" : ""}</option>)}</NativeSelect></div>}
          </div>
        </div>
        <div className="border-t border-slate-100 p-5 lg:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-slate-700">Item Details</h2>{!readOnly && <Button type="button" size="sm" disabled={payload.items.length >= 100} onClick={addItem}><Plus className="size-4" />Add Item</Button>}</div>
          {!readOnly && selectedSellerId && !scopedProducts.length && <p className="mb-3 text-sm text-slate-500">No petroleum products are saved for this seller. <Link className="text-blue-600 underline" to={isAdmin ? "/admin-dashboard/items/add" : "/seller-dashboard/items/add"}>Add an item</Link> with sale type Petroleum Products, or import invoice JSON.</p>}
          <div className="min-w-0 max-w-full overflow-x-auto rounded-lg border border-slate-200">
            <Table className="w-full min-w-[1040px] text-left text-[11px]"><TableHeader className="border-b bg-slate-50 text-slate-600"><TableRow>{["Description", "HS code", "UoM", "Qty", "Price", "Discount", "Val (Excl ST)", "ST (%)", "ST Amt", "Extra", "Further", "Total", "Del"].map((label) => <TableHead key={label} className="px-2 py-2.5 font-medium">{label}</TableHead>)}</TableRow></TableHeader>
              <TableBody className="divide-y divide-slate-100">{payload.items.map((item, index) => <TableRow key={index} onFocus={() => setActiveItem(index)} onClick={() => setActiveItem(index)} className={activeItem === index ? "bg-blue-50/80" : "bg-white"}>
                <TableCell className="w-44 p-1.5">{readOnly ? <span className="block w-40">{item.productDescription}</span> : <NativeSelect aria-label={"Item " + (index + 1)} className="h-9 w-44 rounded-md border border-slate-200 bg-white px-2 text-xs" value={itemLinks[index]?.itemId || (item.productDescription ? "__snapshot" : "")} onChange={(event) => selectProduct(index, event.target.value)} disabled={!selectedSellerId}><option value="">Select...</option>{!itemLinks[index]?.itemId && item.productDescription && <option value="__snapshot">{item.productDescription} (imported / saved)</option>}{itemLinks[index]?.itemId && !scopedProducts.some((product) => product._id === itemLinks[index].itemId) && <option value={itemLinks[index].itemId}>{item.productDescription} (saved item)</option>}{scopedProducts.map((product) => <option key={product._id} value={product._id}>{product.itemName}</option>)}</NativeSelect>}</TableCell>
                <TableCell className="px-2 text-slate-500">{item.hsCode || "—"}</TableCell><TableCell className="max-w-24 px-2 text-slate-500">{item.uoM || "—"}</TableCell>
                <TableCell className="p-1"><Input aria-label={"Quantity item " + (index + 1)} className="h-9 w-16 rounded-md border border-slate-200 bg-slate-50 px-2" type="number" min="0.000001" step="any" required value={item.quantity} onChange={(event) => updateItem(index, "quantity", numericValue(event), true)} /></TableCell>
                <TableCell className="p-1"><Input aria-label={"Price item " + (index + 1)} className="h-9 w-20 rounded-md border border-slate-200 bg-slate-50 px-2" type="number" min="0" step="any" required value={itemLinks[index]?.unitPrice ?? 0} onChange={(event) => changePrice(index, numericValue(event))} /></TableCell>
                <TableCell className="p-1"><Input aria-label={"Discount item " + (index + 1)} className="h-9 w-16 rounded-md border border-slate-200 bg-slate-50 px-2" type="number" min="0" max={(Number(item.quantity) || 0) * (Number(itemLinks[index]?.unitPrice) || 0)} step="any" value={item.discount} onChange={(event) => updateItem(index, "discount", numericValue(event), true)} /></TableCell>
                <TableCell className="px-2 font-medium">{Number(item.valueSalesExcludingST || 0).toFixed(2)}</TableCell><TableCell className="px-2 text-slate-500">{formatPetroleumRate(item.rate) || "0%"}</TableCell><TableCell className="px-2 font-semibold text-blue-600">{Number(item.salesTaxApplicable || 0).toFixed(2)}</TableCell>
                {["extraTax", "furtherTax"].map((key) => <TableCell key={key} className="p-1"><Input aria-label={(key === "extraTax" ? "Extra tax" : "Further tax") + " item " + (index + 1)} className="h-9 w-16 rounded-md border border-slate-200 bg-slate-50 px-2" type="number" min="0" step="any" value={item[key]} onChange={(event) => updateItem(index, key, numericValue(event), true)} /></TableCell>)}
                <TableCell className="px-2 font-semibold">{Number(item.totalValues || 0).toFixed(2)}</TableCell><TableCell className="px-1"><Button variant="destructive" type="button" aria-label={"Remove item " + (index + 1)} disabled={payload.items.length <= 1} onClick={(event) => { event.stopPropagation(); removeItem(index); }} className="p-2 text-red-500 disabled:opacity-30"><Trash2 className="size-3.5" /></Button></TableCell>
              </TableRow>)}</TableBody></Table>
          </div>
          <details className="mt-4 rounded-lg border border-slate-200 bg-slate-50/50 p-3"><summary className="cursor-pointer text-xs font-medium text-slate-600">Additional details · Item {activeItem + 1}</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {additionalAmounts.map(([key, label]) => <Field key={key} id={"petroleum-" + key} label={label} type="number" min="0" step="any" value={currentItem[key] ?? 0} onChange={(event) => updateItem(activeItem, key, numericValue(event), key === "fedPayable")} />)}
              <Field id="petroleum-sro" label="SRO schedule" value={currentItem.sroScheduleNo} readOnly={Boolean(currentLink.itemId)} onChange={(event) => updateItem(activeItem, "sroScheduleNo", event.target.value)} />
              <Field id="petroleum-sro-item" label="SRO item serial" value={currentItem.sroItemSerialNo} readOnly={Boolean(currentLink.itemId)} onChange={(event) => updateItem(activeItem, "sroItemSerialNo", event.target.value)} />
              {petroleumTaxPercent(currentItem.rate) === null && <Field id="petroleum-manual-tax" label="Sales tax amount (non-percentage rate)" type="number" min="0" step="any" value={currentItem.salesTaxApplicable} onChange={(event) => updateItem(activeItem, "salesTaxApplicable", numericValue(event), true)} />}
              {!currentLink.itemId && <>
                <Field id="petroleum-manual-hs" label="Imported HS code" value={currentItem.hsCode} onChange={(event) => updateItem(activeItem, "hsCode", event.target.value)} />
                <Field id="petroleum-manual-uom" label="Imported unit" value={currentItem.uoM} onChange={(event) => updateItem(activeItem, "uoM", event.target.value)} />
                <Field id="petroleum-manual-rate" label="Imported FBR rate" value={currentItem.rate} onChange={(event) => updateItem(activeItem, "rate", event.target.value, true)} />
                <Field id="petroleum-imported-base" label="Imported value excluding ST" type="number" min="0" step="any" value={currentItem.valueSalesExcludingST} onChange={(event) => updateItem(activeItem, "valueSalesExcludingST", numericValue(event))} />
                <Field id="petroleum-imported-total" label="Imported total" type="number" min="0" step="any" value={currentItem.totalValues} onChange={(event) => updateItem(activeItem, "totalValues", numericValue(event))} />
              </>}
            </div>
          </details>
        </div>
      </fieldset>
      <div className="border-t border-slate-200 bg-slate-50/80 p-5 lg:p-6"><div className="ml-auto w-full space-y-2.5 md:w-80">
        {[["Subtotal", totals.subtotal], ["Sales Tax", totals.tax], ["Extra Tax", totals.extra], ["Further Tax", totals.further], ...(totals.fed ? [["FED", totals.fed]] : [])].map(([label, value]) => <div key={label} className="flex justify-between text-xs"><span className="text-slate-600">{label}:</span><span className="font-semibold">{money(value)}</span></div>)}
        <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold"><span>Grand Total:</span><span className="text-blue-600">{money(totals.grand)}</span></div>
        {!readOnly && <Button type="submit" className="mt-3 h-11 w-full bg-blue-600" disabled={Boolean(busy) || !selectedSeller?.isActive}><Save className="size-4" />{busy === "save" ? "Saving..." : id ? "Update Invoice" : "Save Invoice"}</Button>}
        {id && !readOnly && <div className="grid grid-cols-2 gap-2 pt-2"><Button type="button" variant="outline" disabled={Boolean(busy) || dirty} onClick={() => run("validate")}><ShieldCheck className="size-4" />{busy === "validate" ? "Validating..." : "Validate"}</Button><Button type="button" disabled={Boolean(busy) || dirty} onClick={() => run("publish")}><Send className="size-4" />{busy === "publish" ? "Publishing..." : "Publish to FBR"}</Button></div>}
        {dirty && id && <p className="text-xs text-amber-700">Save your changes before validating or publishing.</p>}
        {id && !readOnly && <p className="text-[11px] text-slate-500">Publishing submits this saved invoice to FBR production.</p>}
        {record?.status === "submitting" && <Button type="button" variant="outline" onClick={() => loadRecord().catch((err) => setError(errorMessage(err)))}>Reload status</Button>}
      </div></div>
    </form>
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => downloadJson(displayedPayload, "petroleum-" + (record?.invoiceNumber || id || "draft") + ".json")}><Download className="size-3.5" />Download JSON</Button>
      {id && !readOnly && <Button type="button" variant="ghost" size="sm" disabled={Boolean(busy)} onClick={remove}><Trash2 className="size-3.5" />Delete draft</Button>}
    </div>
    {!readOnly && <details className="rounded-lg border bg-card p-4"><summary className="cursor-pointer text-sm font-medium">Import JSON or download a template</summary><div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3"><Label htmlFor="petroleum-upload" className="flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2"><Upload className="size-4" />Upload JSON</Label><Input id="petroleum-upload" type="file" accept=".json,application/json" onChange={upload} disabled={Boolean(busy)} className="sr-only" /><Button type="button" variant="outline" onClick={() => downloadJson({ ...newPetroleumPayload(), ...sellerFields(selectedSeller), scenarioId: "SN012" }, "petroleum-invoice-template.json")}>Download template</Button></div>
      <Textarea aria-label="Invoice JSON to import" value={importText} onChange={(event) => setImportText(event.target.value)} rows={6} className="font-mono text-xs" />
      <Button type="button" variant="outline" disabled={!importText.trim() || Boolean(busy)} onClick={() => applyImport(importText)}>Import pasted JSON</Button>
      <p className="text-xs text-slate-500">Import fills the form only. Saved buyer and item selections are checked against the assigned seller.</p>
    </div></details>}
    <details className="rounded-lg border bg-card p-4"><summary className="cursor-pointer text-sm font-medium">Preview production JSON</summary><pre className="mt-4 max-h-96 overflow-auto text-xs">{JSON.stringify(displayedPayload, null, 2)}</pre></details>
    {fbrResponse && <details className="rounded-lg border bg-card p-4" open><summary className="cursor-pointer text-sm font-medium">FBR validation / receipt</summary><pre className="mt-4 max-h-96 overflow-auto text-xs">{JSON.stringify(fbrResponse, null, 2)}</pre></details>}
  </div></div>;
}
