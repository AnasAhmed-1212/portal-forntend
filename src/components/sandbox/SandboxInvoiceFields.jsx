import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_BASE_URL, getFbrDate } from "../../lib/api";

const fields = [
  ["hsCode", "HS Code", "text"],
  ["productDescription", "Product Description", "text"],
  ["rate", "Rate", "text", "Use the exact FBR rate description"],
  ["uoM", "Unit of Measure", "text"],
  ["quantity", "Quantity", "number"],
  ["valueSalesExcludingST", "Sales Value Excluding Tax", "number"],
  ["fixedNotifiedValueOrRetailPrice", "Fixed or Retail Price", "number"],
  ["salesTaxApplicable", "Sales Tax Applicable", "number", "Blank calculates supported rates"],
  ["salesTaxWithheldAtSource", "ST Withheld at Source", "number"],
  ["extraTax", "Extra Tax", "number"],
  ["furtherTax", "Further Tax", "number"],
  ["fedPayable", "FED Payable", "number"],
  ["discount", "Discount", "number"],
  ["totalValues", "Total Including Tax", "number", "Blank calculates the total"],
  ["sroScheduleNo", "SRO Schedule No", "text"],
  ["sroItemSerialNo", "SRO Item Serial No", "text"],
];

const labels = "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground";
const itemDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Karachi", day: "2-digit", month: "2-digit", year: "numeric",
});

const useFbrOptions = (sellerId, operation, headers, parameters) => {
  const query = sellerId && parameters ? new URLSearchParams({ sellerId, ...parameters }).toString() : "";
  const url = query && `${API_BASE_URL}/api/sandbox/reference/${operation}?${query}`;
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    axios.get(url, { headers, signal: controller.signal })
      .then(({ data }) => setResult({ url, rows: Array.isArray(data) ? data : [] }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ url, rows: [], error: error.response?.data?.error || "FBR reference lookup failed" });
        }
      });
    return () => controller.abort();
  }, [url, headers]);

  if (!url) return { rows: [] };
  return result?.url === url ? result : { rows: [], loading: true };
};

const referenceValue = (value) => String(value ?? "").trim();
const toOptions = (rows, key) => [...new Set(rows.map((row) => referenceValue(row[key])).filter(Boolean))];

export default function SandboxInvoiceFields({ scenario, item, sellerId, headers, onChange, disabled }) {
  const [loadReferences, setLoadReferences] = useState(false);
  const referenceSeller = loadReferences ? sellerId : "";
  const date = getFbrDate();
  const rates = useFbrOptions(referenceSeller, "SaleTypeToRate", headers, {
    date, transTypeId: scenario.transactionTypeId,
  });
  const units = useFbrOptions(referenceSeller, "HS_UOM", headers, /^\d{4}\.\d{4}$/.test(item.hsCode?.trim()) ? {
    hs_code: item.hsCode.trim(), annexure_id: 3,
  } : null);
  const rateId = rates.rows.find((row) => referenceValue(row.ratE_DESC) === item.rate?.trim())?.ratE_ID;
  const schedules = useFbrOptions(referenceSeller, "SroSchedule", headers, rateId ? { date, rate_id: rateId } : null);
  const scheduleId = schedules.rows.find((row) =>
    referenceValue(row.srO_DESC).toLowerCase() === item.sroScheduleNo?.trim().toLowerCase()
  )?.srO_ID;
  const serials = useFbrOptions(referenceSeller, "SROItem", headers, scheduleId ? {
    date: itemDate.format(new Date()), sro_id: scheduleId,
  } : null);

  const optionSets = {
    productDescription: scenario.id === "SN012"
      ? ["H.O.B.C (97 RON) & MS(95 RON)", "Motor Gasoline/ Motor Spirit (92 RON)"]
      : [],
    rate: toOptions(rates.rows, "ratE_DESC"),
    uoM: toOptions(units.rows, "description"),
    sroScheduleNo: toOptions(schedules.rows, "srO_DESC"),
    sroItemSerialNo: toOptions(serials.rows, "srO_ITEM_DESC"),
  };
  const referenceError = [rates, units, schedules, serials].find((lookup) => lookup.error)?.error;
  const referencesLoading = [rates, units, schedules, serials].some((lookup) => lookup.loading);
  const reducedRate = scenario.item.saleType === "Goods at Reduced Rate";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setLoadReferences((current) => !current)}
          disabled={disabled}
        >
          {loadReferences ? "Hide FBR reference options" : "Load FBR reference options"}
        </Button>
        {referencesLoading && <span role="status" className="text-sm text-muted-foreground">Loading FBR reference options…</span>}
        {referenceError && <span role="status" className="text-sm text-red-700">{referenceError}</span>}
        {loadReferences && !referencesLoading && !referenceError && (
          <span className="text-sm text-muted-foreground">Choose a listed rate, enter an HS code for units, or select a schedule for SRO serial numbers.</span>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map(([field, label, type, placeholder]) => {
          const options = optionSets[field] ?? [];
          const emptyExtraTax = reducedRate && field === "extraTax";
          const listId = options.length ? `sandbox-options-${field}` : undefined;
          return (
            <Label key={field} className="block">
              <span className={labels}>{label}</span>
              <Input
                type={type}
                min={type === "number" ? 0 : undefined}
                step={type === "number" ? "any" : undefined}
                list={listId}
                className="form-control"
                value={emptyExtraTax ? "" : item[field] ?? ""}
                readOnly={emptyExtraTax}
                disabled={disabled}
                placeholder={emptyExtraTax ? "Leave empty for reduced-rate goods" : placeholder}
                onChange={(event) => onChange(field, event.target.value)}
              />
              {listId && (
                <datalist id={listId}>
                  {options.map((option) => <option key={option} value={option} />)}
                </datalist>
              )}
            </Label>
          );
        })}
        <Label className="block sm:col-span-2">
          <span className={labels}>Sale Type</span>
          <Input className="form-control" value={scenario.item.saleType} readOnly />
        </Label>
        {scenario.id === "SN012" && (
          <Label className="block sm:col-span-2">
            <span className={labels}>Petroleum Levy On</span>
            <Input
              className="form-control"
              value={item.petroleumLevyOn ?? ""}
              disabled={disabled}
              onChange={(event) => onChange("petroleumLevyOn", event.target.value)}
              placeholder="No Levy"
            />
          </Label>
        )}
      </div>
    </>
  );
}
