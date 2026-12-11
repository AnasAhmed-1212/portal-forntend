import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { API_BASE_URL } from "../../lib/api";
  import { calculateInvoiceLine, formatTaxRate, isThirdSchedule, roundMoney } from "./invoiceAmounts.js";
  import React, { useState, useEffect, useMemo } from "react";
  import { useNavigate, useParams } from "react-router-dom";
  import axios from "axios";
  import { Combobox } from "@/components/ui/combobox";
  import { FaPlus, FaTrash, FaSave } from "react-icons/fa";
  import { useAuth } from "../../context/authContext";

  const defaultItem = {
    itemId: "",
    productDescription: "",
    hsCode: "",
    uoM: "",
    quantity: 1,
    rate: 0,
    taxRate: "",
    discount: 0,
    salesTaxApplicable: "",
    extraTax: "",
    furtherTax: 0,
    valueSalesExcludingST: 0,
    totalValues: 0,
    itemSaleType: "",
    sroScheduleNo: "",
    sroItemSerialNo: "",
    fedPayable: 0,
    fixedNotifiedValueOrRetailPrice: 0,
    salesTaxWithheldAtSource: 0,
    petroleumLevyOn: 0,
  };

  const productDescriptionOptions = [
    "H.O.B.C (97 RON) & MS(95 RON)",
    "Motor Gasoline/ Motor Spirit (92 RON)",
  ];

  const normalizePetroleumLevy = (value) => {
    if (String(value || "").trim().toLowerCase() === "no levy") return 0;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : "";
  };

  const isPetroleumItem = (item) =>
    String(item?.itemSaleType || "").trim().toLowerCase() === "petroleum products";

  const AddInvoice = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = Boolean(id);

    const [buyers, setBuyers] = useState([]);
    const [availableItems, setAvailableItems] = useState([]);
    const [sellers, setSellers] = useState([]);
    const [selectedSellerId, setSelectedSellerId] = useState("");
    const [loadingInvoice, setLoadingInvoice] = useState(false);
    const [activeItemIndex, setActiveItemIndex] = useState(0);

    const isAdmin = user?.role === "admin";
    const invoiceListPath = isAdmin ? "/admin-dashboard/invoice" : "/seller-dashboard/invoice";

    const seller = isAdmin ? sellers.find((s) => s._id === selectedSellerId) : user?.sellerId;

    const [invoice, setInvoice] = useState({
      invoiceType: "Sale Invoice",
      invoiceDate: new Date().toISOString().slice(0, 10),
      buyerId: "",
      scenarioId: "SN001",
      scenarioManuallySet: false,
      invoiceRefNo: "",
      items: [{ ...defaultItem }],
    });

    const scopedBuyers = useMemo(() => {
      if (!isAdmin) return buyers;
      if (!selectedSellerId) return [];
      return buyers.filter((buyer) => String(buyer.sellerId) === String(selectedSellerId));
    }, [buyers, isAdmin, selectedSellerId]);

    const scopedItems = useMemo(() => {
      if (!isAdmin) return availableItems;
      if (!selectedSellerId) return [];
      return availableItems.filter((item) => String(item.sellerId) === String(selectedSellerId));
    }, [availableItems, isAdmin, selectedSellerId]);

    const selectedBuyer = useMemo(
      () => scopedBuyers.find((buyer) => buyer._id === invoice.buyerId) || null,
      [scopedBuyers, invoice.buyerId]
    );

    const itemOptions = useMemo(
      () =>
        scopedItems.map((i) => ({
          value: i._id,
          label: i.itemName,
        })),
      [scopedItems]
    );



    useEffect(() => {
      const fetchData = async () => {
        try {
          const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
          if (isEditMode) setLoadingInvoice(true);

          const [buyerRes, itemRes] = await Promise.all([
            axios.get(`${API_BASE_URL}/api/buyer/`, { headers }),
            axios.get(`${API_BASE_URL}/api/items/add`, { headers }),
          ]);

          const buyersData = buyerRes.data?.success ? buyerRes.data.data : [];
          const itemsData = itemRes.data?.success ? itemRes.data.data : [];
          setBuyers(buyersData);
          setAvailableItems(itemsData);

          let sellersData = [];
          if (isAdmin) {
            const sellerRes = await axios.get(`${API_BASE_URL}/api/seller/`, { headers });
            sellersData = sellerRes.data?.success ? sellerRes.data.data : [];
            setSellers(sellersData);
          }

          if (isEditMode) {
            const invoiceRes = await axios.get(`${API_BASE_URL}/api/create/${id}`, { headers });
            if (!invoiceRes.data?.success) return;

            const existingInvoice = invoiceRes.data.data;
            const sellerIdValue =
              typeof existingInvoice.sellerId === "object"
                ? existingInvoice.sellerId?._id
                : existingInvoice.sellerId;

            if (isAdmin && sellerIdValue) {
              setSelectedSellerId(String(sellerIdValue));
            }

            const matchedBuyer = buyersData.find(
              (b) =>
                String(b.sellerId?._id || b.sellerId) === String(sellerIdValue) &&
                String(b.ntnNumber || "") === String(existingInvoice.buyerNTNCNIC || "") &&
                b.buyerBusinessName === existingInvoice.buyerBusinessName
            );

            const mappedItems = (existingInvoice.items || []).map((item) => {
              const qty = Number(item.quantity) || 0;
              const valueExcl = Number(item.valueSalesExcludingST) || 0;
              const discount = Number(item.discount) || 0;
              const derivedRate = qty > 0 ? (valueExcl + discount) / qty : 0;
              const matchedItem = itemsData.find(
                (it) =>
                  String(it.sellerId?._id || it.sellerId) === String(sellerIdValue) &&
                  String(it.itemName || "").trim().toLowerCase() ===
                    String(item.productDescription || "").trim().toLowerCase() &&
                  String(it.hsCode || "").trim() === String(item.hsCode || "").trim()
              );

              return {
                itemId: matchedItem?._id || "",
                productDescription: item.productDescription || "",
                hsCode: item.hsCode || "",
                uoM: item.uoM || "",
                quantity: qty,
                rate: item.unitPrice ?? Number(derivedRate.toPrecision(14)),
                taxRate: formatTaxRate(item.rate),
                discount,
                salesTaxApplicable: Number(item.salesTaxApplicable) || 0,
                extraTax: item.extraTax == null || item.extraTax === "" ? "" : Number(item.extraTax) || 0,
                furtherTax: Number(item.furtherTax) || 0,
                valueSalesExcludingST: valueExcl,
                totalValues: Number(item.totalValues) || 0,
                itemSaleType: item.saleType || "",
                sroScheduleNo: item.sroScheduleNo || "",
                sroItemSerialNo: item.sroItemSerialNo || "",
                fedPayable: Number(item.fedPayable) || 0,
                fixedNotifiedValueOrRetailPrice: Number(item.fixedNotifiedValueOrRetailPrice) || 0,
                salesTaxWithheldAtSource: Number(item.salesTaxWithheldAtSource) || 0,
                petroleumLevyOn: normalizePetroleumLevy(item.petroleumLevyOn),
              };
            });

            setInvoice({
              invoiceType: existingInvoice.invoiceType || "Sale Invoice",
              invoiceDate: String(existingInvoice.invoiceDate || "").slice(0, 10),
              buyerId: matchedBuyer?._id || "",
              scenarioId: existingInvoice.scenarioId || "SN001",
              scenarioManuallySet: Boolean(existingInvoice.scenarioId),
              invoiceRefNo: existingInvoice.invoiceRefNo || "",
              items: mappedItems.length ? mappedItems.map((item) => ({
                ...item, ...calculateInvoiceLine(item),
              })) : [{ ...defaultItem }],
            });
          }
        } catch (error) {
          console.error("Data Load Error:", error);
        } finally {
          if (isEditMode) setLoadingInvoice(false);
        }
      };

      fetchData();
    }, [id, isAdmin, isEditMode, navigate, invoiceListPath]);

    const handleInvoiceChange = (e) => {
      const { name, value } = e.target;
      setInvoice((prev) => ({ ...prev, [name]: value }));
    };

    const handleBuyerChange = (buyerId) => {
      const buyer = scopedBuyers.find((entry) => entry._id === buyerId);

      setInvoice((prev) => {
        const scenarioId = !prev.scenarioManuallySet
          ? buyer?.registrationType === "Unregistered"
            ? "SN002"
            : "SN001"
          : prev.scenarioId;

        return { ...prev, buyerId, scenarioId };
      });
    };

    const updateItemCalculations = (items, index) => {
      const item = items[index];
      const amounts = calculateInvoiceLine(item);
      items[index] = { ...item, valueSalesExcludingST: amounts.valueSalesExcludingST,
        salesTaxApplicable: amounts.manualTax ? item.salesTaxApplicable : amounts.salesTaxApplicable,
        totalValues: amounts.totalValues, manualTax: amounts.manualTax };
      setInvoice((prev) => ({ ...prev, items }));
    };

    const handleItemSelect = (index, selectedOption) => {
      setActiveItemIndex(index);

      if (!selectedOption) {
        const cleared = [...invoice.items];
        cleared[index] = { ...defaultItem };
        setInvoice((prev) => ({ ...prev, items: cleared }));
        return;
      }

      const selectedItem = scopedItems.find((i) => i._id === selectedOption.value);
      if (!selectedItem) return;

      const newItems = [...invoice.items];
      newItems[index] = {
        ...newItems[index],
        itemId: selectedItem._id,
        productDescription: selectedItem.itemName,
        hsCode: selectedItem.hsCode,
        uoM: selectedItem.unitOfMeasurement || "",
        rate: selectedItem.sellingPrice || 0,
        taxRate: selectedItem.taxRate ?? "",
        salesTaxApplicable: "",
        fixedNotifiedValueOrRetailPrice: 0,
        salesTaxWithheldAtSource: 0,
        fedPayable: 0,
        itemSaleType: selectedItem.itemSaleType,
        sroScheduleNo: selectedItem.sroSchedule || "",
        sroItemSerialNo: selectedItem.sroItem || "",
        petroleumLevyOn:
          String(selectedItem.itemSaleType || "").trim().toLowerCase() === "petroleum products"
            ? normalizePetroleumLevy(newItems[index].petroleumLevyOn)
            : 0,
      };
      updateItemCalculations(newItems, index);
    };

    const handleRowChange = (index, field, value) => {
      setActiveItemIndex(index);
      const newItems = [...invoice.items];
      newItems[index] = { ...newItems[index], [field]: value };
      if (newItems[index].manualTax && ["quantity", "rate", "discount", "fixedNotifiedValueOrRetailPrice"].includes(field)) {
        newItems[index].salesTaxApplicable = "";
      }
      updateItemCalculations(newItems, index);
    };

    const handleProductDescriptionChange = (value) => {
      setInvoice((prev) => ({
        ...prev,
        items: prev.items.map((item, index) =>
          index === activeItemIndex ? { ...item, productDescription: value } : item
        ),
      }));
    };

    const removeItem = (index) => {
      if (invoice.items.length > 1) {
        const filtered = invoice.items.filter((_, i) => i !== index);
        setInvoice({ ...invoice, items: filtered });
        setActiveItemIndex((current) => {
          if (current === index) return Math.min(index, filtered.length - 1);
          return current > index ? current - 1 : current;
        });
      }
    };

    const addNewItem = () => {
      setActiveItemIndex(invoice.items.length);
      setInvoice({ ...invoice, items: [...invoice.items, { ...defaultItem }] });
    };

    const totals = useMemo(() => {
      return invoice.items.reduce(
        (acc, item) => {
          const line = calculateInvoiceLine(item);
          acc.subtotal += line.valueSalesExcludingST;
          acc.st += Number(line.salesTaxApplicable);
          acc.et += Number(line.extraTax);
          acc.ft += line.furtherTax;
          acc.fed += line.fedPayable;
          acc.grand += line.totalValues;
          return acc;
        },
        { subtotal: 0, st: 0, et: 0, ft: 0, fed: 0, grand: 0 }
      );
    }, [invoice.items]);

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!seller || !invoice.buyerId) return toast.error("Missing Seller or Buyer info");
      if (!seller.isActive) return toast.error("Selected seller is inactive. Please activate seller first.");

      if (!selectedBuyer) return toast.error("Selected buyer is invalid for this seller.");
      if (invoice.invoiceType !== "Sale Invoice" && !invoice.invoiceRefNo.trim()) {
        return toast.error("Enter the original FBR invoice number.");
      }
      const lineAmounts = invoice.items.map(calculateInvoiceLine);
      for (const [index, item] of invoice.items.entries()) {
        const line = `Item ${index + 1}`;
        const amounts = lineAmounts[index];
        if (!/^\d{4}\.\d{4}$/.test(item.hsCode) || !item.uoM.trim() ||
          !item.productDescription.trim() || !item.itemSaleType.trim() || !formatTaxRate(item.taxRate)) {
          return toast.error(`${line}: Select an item with a description, HS code, unit, sale type and FBR rate.`);
        }
        if (amounts.valueSalesExcludingST < 0) return toast.error(`${line}: Discount exceeds the line value.`);
        if (amounts.manualTax && amounts.salesTaxApplicable === "") return toast.error(`${line}: Enter the sales tax amount for this rate.`);
        if (isThirdSchedule(item.itemSaleType) && !(Number(item.fixedNotifiedValueOrRetailPrice) > 0)) {
          return toast.error(`${line}: Enter the fixed notified value or retail price.`);
        }
      }

      const localPayload = {
        sellerId: seller._id,
        invoiceType: invoice.invoiceType,
        invoiceDate: invoice.invoiceDate,
        sellerBusinessName: seller.sellerBusinessName || "",
        sellerProvince: seller.sellerProvince || "",
        sellerNTNCNIC: seller.sellerNTNCNIC || "",
        sellerAddress: seller.sellerAddress || "",
        buyerNTNCNIC: selectedBuyer.ntnNumber || "",
        buyerBusinessName: selectedBuyer.buyerBusinessName || "",
        buyerProvince: selectedBuyer.province || "",
        buyerAddress: selectedBuyer.address || "",
        invoiceRefNo: invoice.invoiceRefNo.trim(),
        scenarioId: invoice.scenarioId.trim() || "SN001",
        buyerRegistrationType: selectedBuyer.registrationType || "Registered",
        items: invoice.items.map((itm, index) => {
          const amounts = lineAmounts[index];

          return {
            hsCode: itm.hsCode || "",
            productDescription: itm.productDescription || "",
            rate: formatTaxRate(itm.taxRate),
            uoM: itm.uoM || "",
            quantity: Number(itm.quantity),
            unitPrice: Number(itm.rate),
            totalValues: amounts.totalValues,
            valueSalesExcludingST: amounts.valueSalesExcludingST,
            fixedNotifiedValueOrRetailPrice: roundMoney(Number(itm.fixedNotifiedValueOrRetailPrice) || 0),
            salesTaxApplicable: amounts.salesTaxApplicable,
            extraTax: amounts.extraTax,
            furtherTax: amounts.furtherTax,
            sroScheduleNo: itm.sroScheduleNo || "",
            fedPayable: amounts.fedPayable,
            discount: amounts.discount,
            salesTaxWithheldAtSource: roundMoney(Number(itm.salesTaxWithheldAtSource) || 0),
            saleType: itm.itemSaleType,
            sroItemSerialNo: itm.sroItemSerialNo || "",
            ...(isPetroleumItem(itm)
              ? { petroleumLevyOn: Number(itm.petroleumLevyOn) }
              : {}),
          };
        }),
      };

      try {
        if (isEditMode) {
          await axios.put(`${API_BASE_URL}/api/create/${id}`, localPayload, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          });
          toast.success("Invoice updated successfully");
        } else {
          await axios.post(`${API_BASE_URL}/api/create/items`, localPayload, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          });
          toast.success("Invoice saved successfully");
        }
        navigate(invoiceListPath);
      } catch (err) {
        console.error("Payload Error:", err.response?.data || err.message);
        toast.error(`Error: ${err.response?.data?.error || err.response?.data?.message || "Check console for details"}`);
      }
    };

    if (loadingInvoice) {
      return (
        <div className="p-4 lg:p-6 bg-slate-50 min-h-screen flex items-center justify-center">
          <div className="text-slate-600">Loading invoice...</div>
        </div>
      );
    }

    return (
      <div className="portal-form page-shell">
        <form onSubmit={handleSubmit} className="surface-card mx-auto max-w-7xl overflow-hidden">
          <div className="p-4 lg:p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-xl lg:text-2xl font-bold text-slate-800 flex items-center gap-2">
              {isEditMode ? "Edit Invoice" : "Create Invoice"}
            </h2>
          </div>

          <div className="p-4 lg:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="invoice-type" className="mb-1 text-xs font-medium text-muted-foreground">Invoice type</Label>
                <NativeSelect id="invoice-type" name="invoiceType" value={invoice.invoiceType} onChange={handleInvoiceChange}>
                  <option>Sale Invoice</option>
                  <option>Debit Note</option>
                  {invoice.invoiceType === "Credit Note" && <option>Credit Note</option>}
                </NativeSelect>
              </div>
              <div>
                <Label htmlFor="invoice-buyer" className="mb-1 text-xs font-medium text-muted-foreground">Buyer</Label>
                <div className="mt-1 space-y-2">
                  <NativeSelect id="invoice-buyer"
                    required
                    value={invoice.buyerId}
                    onChange={(e) => handleBuyerChange(e.target.value)}
                  >
                    <option value="">Select a Buyer</option>
                    {scopedBuyers.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.buyerName}
                      </option>
                    ))}
                  </NativeSelect>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">Buyer NTN</span>
                    <span className="mt-0.5 block text-sm font-medium text-slate-700 break-all">
                      {selectedBuyer?.ntnNumber || "Select a buyer"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-xs font-bold text-slate-500 uppercase">Invoice Date</Label>
                <Input required type="date" name="invoiceDate" value={invoice.invoiceDate} onChange={handleInvoiceChange} className="w-full mt-1 p-2 lg:p-3 border rounded-lg text-sm" />
              </div>
              <div>
                <Label htmlFor="invoice-scenario" className="mb-1 text-xs font-medium text-muted-foreground">Scenario ID</Label>
                <Input
                  id="invoice-scenario"
                  name="scenarioId"
                  type="text"
                  value={invoice.scenarioId}
                  onChange={(event) => {
                    const scenarioId = event.target.value;
                    setInvoice((prev) => ({ ...prev, scenarioId, scenarioManuallySet: true }));
                  }}
                  placeholder="SN001"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <div>
                <Label htmlFor="invoice-reference" className="mb-1 text-xs font-medium text-muted-foreground">
                  {invoice.invoiceType === "Sale Invoice"
                    ? "Invoice Reference No. (optional)"
                    : "Original FBR Invoice Number"}
                </Label>
                <Input
                  id="invoice-reference"
                  name="invoiceRefNo"
                  type="text"
                  required={invoice.invoiceType !== "Sale Invoice"}
                  value={invoice.invoiceRefNo}
                  onChange={handleInvoiceChange}
                />
              </div>
              {isPetroleumItem(invoice.items[activeItemIndex]) && <div>
                <Label className="text-xs font-bold text-slate-500 uppercase">
                  Petroleum Levy On (Item {activeItemIndex + 1})
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={invoice.items[activeItemIndex]?.petroleumLevyOn ?? 0}
                  onChange={(e) => handleRowChange(activeItemIndex, "petroleumLevyOn", e.target.value)}
                  className="w-full mt-1 p-2 lg:p-3 border border-slate-300 rounded-lg text-sm"
                  placeholder="0 means no levy"
                />
                <p className="mt-1 text-xs text-slate-500">Enter the quantity subject to levy; use 0 for no levy.</p>
              </div>}
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-xs font-bold text-slate-500 uppercase">
                  Product Description (Item {activeItemIndex + 1})
                </Label>
                <Input
                  type="text"
                  list="product-description-options"
                  required
                  value={invoice.items[activeItemIndex]?.productDescription || ""}
                  onChange={(e) => handleProductDescriptionChange(e.target.value)}
                  className="w-full mt-1 p-2 lg:p-3 border rounded-lg text-sm"
                  placeholder="Select or enter product description"
                />
                <datalist id="product-description-options">
                  {productDescriptionOptions.map((description) => (
                    <option key={description} value={description} />
                  ))}
                </datalist>
              </div>
              {isAdmin && (
                <div>
                  <Label htmlFor="invoice-seller" className="mb-1 text-xs font-medium text-muted-foreground">Seller</Label>
                  <NativeSelect id="invoice-seller"
                    required={isAdmin}
                    value={selectedSellerId}
                    onChange={(e) => {
                      setSelectedSellerId(e.target.value);
                      setInvoice((prev) => ({ ...prev, buyerId: "" }));
                    }}
                  >
                    <option value="">Select a Seller</option>
                    {sellers.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.sellerBusinessName} {s.isActive ? "" : "(Inactive)"}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 lg:p-6 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <h3 className="font-bold text-slate-700 text-lg">Item Details</h3>
              <Button type="button" onClick={addNewItem} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-blue-700 transition flex items-center gap-2">
                <FaPlus /> Add Item
              </Button>
            </div>

            <fieldset className="mb-4 grid gap-3 sm:grid-cols-3">
              <legend className="mb-2 text-sm font-semibold text-slate-700">Tax details for item {activeItemIndex + 1}</legend>
              {[
                ["fixedNotifiedValueOrRetailPrice", "Fixed notified value or retail price"],
                ["salesTaxWithheldAtSource", "Sales tax withheld at source"],
                ["fedPayable", "FED payable"],
              ].map(([field, label]) => (
                <Label key={field} className="grid gap-1 text-xs font-medium text-muted-foreground">
                  {label}
                  <Input type="number" min="0" step="0.01" value={invoice.items[activeItemIndex]?.[field] ?? ""}
                    onChange={(event) => handleRowChange(activeItemIndex, field, event.target.value)}
                    className="mt-1 block w-full rounded border p-2 text-sm" />
                </Label>
              ))}
            </fieldset>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <Table className="w-full text-left text-[11px] min-w-[900px]">
                <TableHeader className="bg-slate-50 text-slate-600 border-b">
                  <TableRow>
                    <TableHead className="p-2">Description</TableHead>
                    <TableHead className="p-2">HS code</TableHead>
                    <TableHead className="p-2">UoM</TableHead>
                    <TableHead className="p-2">Qty</TableHead>
                    <TableHead className="p-2">Price</TableHead>
                    <TableHead className="p-2">Discount</TableHead>
                    <TableHead className="p-2">Val (Excl ST)</TableHead>
                    <TableHead className="p-2">ST (%)</TableHead>
                    <TableHead className="p-2">ST Amt</TableHead>
                    <TableHead className="p-2">Extra</TableHead>
                    <TableHead className="p-2">Further</TableHead>
                    <TableHead className="p-2">Total</TableHead>
                    <TableHead className="p-2 text-center">Del</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y">
                  {invoice.items.map((itm, idx) => (
                    <TableRow
                      key={idx}
                      onClick={() => setActiveItemIndex(idx)}
                      className={activeItemIndex === idx ? "bg-blue-50" : "hover:bg-slate-50"}
                    >
                      <TableCell className="p-1 w-40">
                        <Combobox
                          options={itemOptions}
                          value={
                            itemOptions.find((opt) => opt.value === itm.itemId) ||
                            (itm.productDescription
                              ? { value: `manual-${idx}`, label: itm.productDescription }
                              : null)
                          }
                          onChange={(opt) => handleItemSelect(idx, opt)}
                          placeholder="Select..."
                          isClearable

                          className="text-xs"



                          noOptionsMessage={() => "No items found"}
                        />
                      </TableCell>
                      <TableCell className="p-1 text-slate-500">{itm.hsCode}</TableCell>
                      <TableCell className="p-1 text-slate-500">{itm.uoM}</TableCell>
                      <TableCell className="p-1"><Input required type="number" min="0" step="any" value={itm.quantity} onChange={(e) => handleRowChange(idx, "quantity", e.target.value)} className="w-14 border p-1 rounded text-sm" /></TableCell>
                      <TableCell className="p-1"><Input required type="number" min="0" step="any" value={itm.rate} onChange={(e) => handleRowChange(idx, "rate", e.target.value)} className="w-16 border p-1 rounded text-sm" /></TableCell>
                      <TableCell className="p-1"><Input type="number" min="0" step="any" value={itm.discount} onChange={(e) => handleRowChange(idx, "discount", e.target.value)} className="w-14 border p-1 rounded text-sm" /></TableCell>
                      <TableCell className="p-1 font-medium">{itm.valueSalesExcludingST}</TableCell>
                      <TableCell className="p-1 text-slate-400">{formatTaxRate(itm.taxRate)}</TableCell>
                      <TableCell className="p-1 text-blue-600 font-bold">{itm.manualTax ? (
                        <Input required type="number" min="0" step="0.01" aria-label={`Sales tax amount for item ${idx + 1}`}
                          value={itm.salesTaxApplicable} onChange={(e) => handleRowChange(idx, "salesTaxApplicable", e.target.value)} className="w-20 border p-1 rounded text-sm" />
                      ) : itm.salesTaxApplicable}</TableCell>
                      <TableCell className="p-1"><Input type="number" min="0" step="any" value={itm.extraTax} onChange={(e) => handleRowChange(idx, "extraTax", e.target.value)} className="w-14 border p-1 rounded text-sm" /></TableCell>
                      <TableCell className="p-1"><Input type="number" min="0" step="any" value={itm.furtherTax} onChange={(e) => handleRowChange(idx, "furtherTax", e.target.value)} className="w-14 border p-1 rounded text-sm" /></TableCell>
                      <TableCell className="p-1 font-bold text-slate-900">{itm.totalValues}</TableCell>
                      <TableCell className="p-1 text-center">
                        <Button variant="destructive" type="button" onClick={() => removeItem(idx)} className="text-red-400 hover:text-red-600 transition p-1">
                          <FaTrash />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="p-4 lg:p-6 bg-slate-50 border-t flex flex-col md:flex-row justify-between items-start gap-4">
            <div className="w-full md:w-80 lg:ml-auto space-y-2 text-sm">
              <div className="flex justify-between"><span>Subtotal:</span><span className="font-bold">PKR {totals.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Sales Tax:</span><span className="font-bold">PKR {totals.st.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Extra Tax:</span><span className="font-bold">PKR {totals.et.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Further Tax:</span><span className="font-bold">PKR {totals.ft.toFixed(2)}</span></div>
              {totals.fed > 0 && <div className="flex justify-between"><span>FED:</span><span className="font-bold">PKR {totals.fed.toFixed(2)}</span></div>}
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-800 text-xl">
                <span>Grand Total:</span><span className="text-blue-700">PKR {totals.grand.toFixed(2)}</span>
              </div>
              <Button type="submit" className="h-10 px-4">
                <FaSave /> {isEditMode ? "Update Invoice" : "Save Invoice"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    );
  };

  export default AddInvoice;
